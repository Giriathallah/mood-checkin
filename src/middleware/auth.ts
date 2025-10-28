import { RequestHandler } from "express";
import { env } from "../config/env.js";

export const apiKeyAuth: RequestHandler = (req, res, next) => {
  const headerKey = req.header("x-api-key");
  if (!headerKey || headerKey !== env.API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
};
