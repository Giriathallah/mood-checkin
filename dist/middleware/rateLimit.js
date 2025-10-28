import rateLimit from "express-rate-limit";
const MAX = Number(process.env.RATE_LIMIT_MAX ?? 10000);
const WINDOW_MS = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000);
export const apiLimiter = rateLimit({
    windowMs: WINDOW_MS,
    max: MAX,
    standardHeaders: true,
    legacyHeaders: false,
});
