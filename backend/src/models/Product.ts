import { Schema, model, Types } from "mongoose";

export interface ProductDocument {
  _id: Types.ObjectId;
  tenantId: string;
  name: string;
  salePrice: number;
  costPrice: number;
  stock: number;
}

const productSchema = new Schema<ProductDocument>(
  {
    tenantId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    salePrice: { type: Number, required: true, min: 0 },
    costPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

productSchema.index({ tenantId: 1, name: "text" });
productSchema.index({ tenantId: 1, stock: 1 });

export const Product = model<ProductDocument>("Product", productSchema);
