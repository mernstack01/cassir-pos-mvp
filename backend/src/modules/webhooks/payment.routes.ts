import crypto from "crypto";
import { Router } from "express";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { env } from "../../config/env.js";
import { ProcessedWebhook } from "../../models/ProcessedWebhook.js";
import { Order } from "../../models/Order.js";
import { invalidateSalesReportCache } from "../../services/reportCache.js";

const webhookSchema = z.object({
  eventId: z.string().min(1),
  tenantId: z.string().min(1),
  orderId: z.string().refine(Types.ObjectId.isValid, "Invalid orderId"),
  status: z.literal("paid")
});

export const paymentWebhookRouter = Router();

paymentWebhookRouter.post("/payment", async (req, res, next) => {
  const signature = req.header("x-payment-signature");
  const rawBody = req.rawBody;
  if (!signature || !rawBody) {
    res.status(401).json({ message: "Missing webhook signature" });
    return;
  }

  const expected = crypto.createHmac("sha256", env.webhookSecret).update(rawBody).digest("hex");
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  const valid = signatureBuffer.length === expectedBuffer.length && crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  if (!valid) {
    res.status(401).json({ message: "Invalid webhook signature" });
    return;
  }

  const parsed = webhookSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid webhook payload", issues: parsed.error.issues });
    return;
  }

  if (!env.tenantIds.has(parsed.data.tenantId)) {
    res.status(401).json({ message: "Missing or unknown tenant" });
    return;
  }

  const alreadyProcessed = await ProcessedWebhook.exists({
    tenantId: parsed.data.tenantId,
    eventId: parsed.data.eventId
  });

  if (alreadyProcessed) {
    res.json({ ok: true, duplicate: true, paidNow: false });
    return;
  }

  const session = await mongoose.startSession();
  let paidNow = false;

  try {
    await session.withTransaction(async () => {
      await ProcessedWebhook.create(
        [{
          tenantId: parsed.data.tenantId,
          eventId: parsed.data.eventId,
          orderId: new Types.ObjectId(parsed.data.orderId)
        }],
        { session }
      );

      const update = await Order.updateOne(
        {
          _id: parsed.data.orderId,
          tenantId: parsed.data.tenantId,
          status: "pending_payment"
        },
        {
          $set: { status: "paid", paidAt: new Date() }
        },
        { session }
      );

      if (update.matchedCount === 0) {
        const existing = await Order.findOne({ _id: parsed.data.orderId, tenantId: parsed.data.tenantId })
          .select("_id status")
          .session(session);

        if (!existing) {
          throw Object.assign(new Error("Order not found for tenant"), { status: 404 });
        }
        return;
      }

      paidNow = update.modifiedCount === 1;
    });

    if (paidNow) {
      await invalidateSalesReportCache(parsed.data.tenantId);
    }

    res.json({ ok: true, duplicate: false, paidNow });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      res.json({ ok: true, duplicate: true, paidNow: false });
      return;
    }

    const status = (error as { status?: number }).status ?? 500;
    if (status !== 500) {
      res.status(status).json({ message: (error as Error).message });
      return;
    }
    next(error);
  } finally {
    await session.endSession();
  }
});
