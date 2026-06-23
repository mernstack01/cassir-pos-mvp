import crypto from "crypto";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { env } from "../config/env.js";
import { Order } from "../models/Order.js";
import { ProcessedWebhook } from "../models/ProcessedWebhook.js";
import { invalidateSalesReportCache } from "./reportCache.js";

export const paymentWebhookSchema = z.object({
  eventId: z.string().min(1),
  tenantId: z.string().min(1),
  orderId: z.string().refine(Types.ObjectId.isValid, "Invalid orderId"),
  status: z.literal("paid")
});

export type PaymentWebhookPayload = z.infer<typeof paymentWebhookSchema>;

export interface PaymentWebhookResult {
  ok: true;
  duplicate: boolean;
  paidNow: boolean;
}

export const signPaymentWebhookBody = (rawBody: Buffer | string) =>
  crypto.createHmac("sha256", env.webhookSecret).update(rawBody).digest("hex");

export const isValidPaymentWebhookSignature = (rawBody: Buffer, signature: string) => {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;

  const expected = Buffer.from(signPaymentWebhookBody(rawBody), "hex");
  const received = Buffer.from(signature, "hex");
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
};

export const processPaymentWebhook = async (payload: PaymentWebhookPayload): Promise<PaymentWebhookResult> => {
  if (!env.tenantIds.has(payload.tenantId)) {
    throw Object.assign(new Error("Missing or unknown tenant"), { status: 401 });
  }

  const alreadyProcessed = await ProcessedWebhook.exists({
    tenantId: payload.tenantId,
    eventId: payload.eventId
  });

  if (alreadyProcessed) {
    return { ok: true, duplicate: true, paidNow: false };
  }

  const session = await mongoose.startSession();
  let paidNow = false;

  try {
    await session.withTransaction(async () => {
      await ProcessedWebhook.create(
        [{
          tenantId: payload.tenantId,
          eventId: payload.eventId,
          orderId: new Types.ObjectId(payload.orderId)
        }],
        { session }
      );

      const update = await Order.updateOne(
        {
          _id: payload.orderId,
          tenantId: payload.tenantId,
          status: "pending_payment"
        },
        {
          $set: { status: "paid", paidAt: new Date() }
        },
        { session }
      );

      if (update.matchedCount === 0) {
        const existing = await Order.findOne({ _id: payload.orderId, tenantId: payload.tenantId })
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
      await invalidateSalesReportCache(payload.tenantId);
    }

    return { ok: true, duplicate: false, paidNow };
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return { ok: true, duplicate: true, paidNow: false };
    }
    throw error;
  } finally {
    await session.endSession();
  }
};
