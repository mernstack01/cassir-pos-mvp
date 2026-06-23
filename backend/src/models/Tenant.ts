import { Schema, model } from "mongoose";

export interface TenantDocument {
  _id: string;
  name: string;
}

const tenantSchema = new Schema<TenantDocument>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true }
  },
  { timestamps: true }
);

export const Tenant = model<TenantDocument>("Tenant", tenantSchema);
