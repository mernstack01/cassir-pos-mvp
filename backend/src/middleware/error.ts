import type { ErrorRequestHandler } from "express";
import { HttpError } from "../utils/http.js";

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ message: error.message, details: error.details });
    return;
  }

  console.error(error);
  res.status(500).json({ message: "Internal server error" });
};
