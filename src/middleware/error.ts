import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger.js";

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  const status = typeof err.status === "number" ? err.status : 500;
  const isProd = process.env.NODE_ENV === "production";

  // Prisma unique constraint
  if (err?.code === "P2002") {
    return res
      .status(409)
      .json({ error: "Duplicate resource", details: err.meta?.target });
  }

  // Zod forwarded error
  if (status === 400 && err.issues) {
    return res.status(400).json({ error: "Bad Request", issues: err.issues });
  }

  if (!isProd) {
    logger.error({ err }, "Unhandled error");
  }

  return res
    .status(status)
    .json({ error: status === 500 ? "Internal Server Error" : err.message });
}
