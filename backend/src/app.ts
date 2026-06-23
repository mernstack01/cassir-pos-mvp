import express from "express";
import type { Request } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { apiRouter } from "./routes/index.js";
import { errorHandler } from "./middleware/error.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(morgan("dev"));
app.use(express.json({
  verify: (req, _res, buf) => {
    (req as Request).rawBody = Buffer.from(buf);
  }
}));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api", apiRouter);
app.use(errorHandler);
