import { Schema, model, Types } from "mongoose";

export interface ProcessedWebhookDocument {
  _id: Types.ObjectId;
  tenantId: string;
  eventId: string;
  orderId?: Types.ObjectId;
}

const processedWebhookSchema = new Schema<ProcessedWebhookDocument>(
  {
    tenantId: { type: String, required: true },
    eventId: { type: String, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" }
  },
  { timestamps: true }
);

processedWebhookSchema.index({ tenantId: 1, eventId: 1 }, { unique: true });

export const ProcessedWebhook = model<ProcessedWebhookDocument>("ProcessedWebhook", processedWebhookSchema);
