import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { Role } from "../models/User.js";

export interface JwtUser {
  userId: string;
  tenantId: string;
  role: Role;
}

const isJwtUser = (value: unknown): value is JwtUser => {
  const candidate = value as Partial<JwtUser>;
  return (
    typeof candidate.userId === "string" &&
    typeof candidate.tenantId === "string" &&
    (candidate.role === "admin" || candidate.role === "cashier")
  );
};

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    res.status(401).json({ message: "Missing bearer token" });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (!isJwtUser(decoded) || !env.tenantIds.has(decoded.tenantId)) {
      res.status(401).json({ message: "Missing or unknown tenant" });
      return;
    }

    req.user = {
      userId: decoded.userId,
      tenantId: decoded.tenantId,
      role: decoded.role
    };
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
};
