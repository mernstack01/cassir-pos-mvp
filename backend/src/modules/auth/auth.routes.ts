import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../../config/env.js";
import { User } from "../../models/User.js";
import { validateBody } from "../../middleware/validate.js";

const loginSchema = z.object({
  tenantId: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(1)
});

export const authRouter = Router();

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const { tenantId, email, password } = req.body as z.infer<typeof loginSchema>;

  if (!env.tenantIds.has(tenantId)) {
    res.status(401).json({ message: "Missing or unknown tenant" });
    return;
  }

  const user = await User.findOne({ tenantId, email: email.toLowerCase() })
    .select("_id tenantId email passwordHash role name")
    .lean();

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ message: "Invalid credentials" });
    return;
  }

  const token = jwt.sign(
    { userId: user._id.toString(), tenantId: user.tenantId, role: user.role },
    env.jwtSecret,
    { expiresIn: "8h" }
  );

  res.json({
    token,
    user: { userId: user._id, tenantId: user.tenantId, role: user.role, name: user.name, email: user.email }
  });
});
