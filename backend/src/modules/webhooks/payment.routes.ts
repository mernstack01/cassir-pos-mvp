import { Router } from "express";
import {
  isValidPaymentWebhookSignature,
  paymentWebhookSchema,
  processPaymentWebhook
} from "../../services/paymentWebhook.js";

export const paymentWebhookRouter = Router();

paymentWebhookRouter.post("/payment", async (req, res, next) => {
  const signature = req.header("x-payment-signature");
  const rawBody = req.rawBody;
  if (!signature || !rawBody) {
    res.status(401).json({ message: "Missing webhook signature" });
    return;
  }

  if (!isValidPaymentWebhookSignature(rawBody, signature)) {
    res.status(401).json({ message: "Invalid webhook signature" });
    return;
  }

  const parsed = paymentWebhookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid webhook payload", issues: parsed.error.issues });
    return;
  }

  try {
    res.json(await processPaymentWebhook(parsed.data));
  } catch (error) {
    const status = (error as { status?: number }).status ?? 500;
    if (status !== 500) {
      res.status(status).json({ message: (error as Error).message });
      return;
    }
    next(error);
  }
});
