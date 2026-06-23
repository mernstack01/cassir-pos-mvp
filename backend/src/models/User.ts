import { Schema, model, Types } from "mongoose";

export type Role = "admin" | "cashier";

export interface UserDocument {
  _id: Types.ObjectId;
  tenantId: string;
  email: string;
  passwordHash: string;
  role: Role;
  name: string;
}

const userSchema = new Schema<UserDocument>(
  {
    tenantId: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "cashier"], required: true },
    name: { type: String, required: true }
  },
  { timestamps: true }
);

userSchema.index({ tenantId: 1, email: 1 }, { unique: true });

export const User = model<UserDocument>("User", userSchema);
