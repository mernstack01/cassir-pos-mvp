import { Router } from "express";
import { Types } from "mongoose";
import { authenticate } from "../../middleware/auth.js";
import {
  isValidPaymentWebhookSignature,
  paymentWebhookSchema,
  processPaymentWebhook,
  signPaymentWebhookBody
} from "../../services/paymentWebhook.js";

export const devRouter = Router();

devRouter.post("/pay-order/:orderId", authenticate, async (req, res, next) => {
  const orderId = String(req.params.orderId);
  if (!Types.ObjectId.isValid(orderId)) {
    res.status(404).json({ message: "Order not found" });
    return;
  }

  const payload = {
    eventId: `dev_${orderId}_${Date.now()}`,
    tenantId: req.user!.tenantId,
    orderId,
    status: "paid" as const
  };
  const rawBody = Buffer.from(JSON.stringify(payload));
  const signature = signPaymentWebhookBody(rawBody);

  if (!isValidPaymentWebhookSignature(rawBody, signature)) {
    res.status(500).json({ message: "Generated webhook signature failed verification" });
    return;
  }

  const parsed = paymentWebhookSchema.parse(payload);

  try {
    const result = await processPaymentWebhook(parsed);
    res.json({
      ...result,
      simulatedWebhook: {
        payload,
        signatureHeader: "x-payment-signature",
        signature
      }
    });
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    if (status !== 500) {
      res.status(status).json({ message: (error as Error).message });
      return;
    }
    next(error);
  }
});
