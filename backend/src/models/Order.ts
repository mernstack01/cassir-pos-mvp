import { Schema, model, Types } from "mongoose";

export type OrderStatus = "pending_payment" | "paid";

export interface OrderItem {
  productId: Types.ObjectId;
  productName: string;
  quantity: number;
  salePrice: number;
  costPrice: number;
  lineTotal: number;
}

export interface OrderDocument {
  _id: Types.ObjectId;
  tenantId: string;
  cashierId: Types.ObjectId;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<OrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    salePrice: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>(
  {
    tenantId: { type: String, required: true, index: true },
    cashierId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ["pending_payment", "paid"], required: true, index: true },
    paidAt: { type: Date }
  },
  { timestamps: true }
);

orderSchema.index({ tenantId: 1, status: 1, paidAt: 1 });
orderSchema.index({ tenantId: 1, cashierId: 1, createdAt: -1 });

export const Order = model<OrderDocument>("Order", orderSchema);
