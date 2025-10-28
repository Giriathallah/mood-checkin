import express, { type Request, type RequestHandler } from "express";
// import type { ParamsDictionary, ParsedQs } from "express-serve-static-core";
import helmet from "helmet";
import cors from "cors";
import pinoHttp, { type Options as PinoHttpOptions } from "pino-http";
// import path from "node:path";
// import redoc from "redoc-express";
import { nanoid } from "nanoid";
import { IncomingMessage } from "http";
import { api } from "./routes/index.js";
import { apiKeyAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { corsOrigins } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { prisma } from "./db/prisma.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json());

const pinoMw: RequestHandler = (
  pinoHttp as unknown as (opts?: PinoHttpOptions) => RequestHandler
)({
  logger,
  genReqId: () => nanoid(10),
  autoLogging: {
    ignore: (req: IncomingMessage) => {
      const url = req.url ?? "";
      return url.startsWith("/healthz") || url.startsWith("/readyz");
    },
  },
});

if (process.env.NODE_ENV !== "test" && process.env.NODE_ENV !== "perf") {
  app.use(pinoMw);
}
// app.use(
//   pinoHttp({
//     logger,
//     genReqId: () => nanoid(10),
//     autoLogging: {
//       ignore: (req: Request) =>
//         req.url?.startsWith("/healthz") || req.url?.startsWith("/readyz"),
//     },
//   })
// );

app.get("/healthz", (_req, res) => res.json({ ok: true }));
app.get("/readyz", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ db: "ok" });
  } catch {
    return res.status(503).json({ db: "down" });
  }
});

// const openapiPath = path.join(process.cwd(), "/openApi.yaml");

// app.get(
//   "/redoc",
//   redoc({
//     title: "Mood Check-In API Docs",
//     specUrl: "/openApi.yaml",
//   })
// );

// app.get("/openApi.yaml", (_req, res) => res.sendFile(openapiPath));

app.use(apiLimiter);
app.use(apiKeyAuth);
app.use("/v1", api);

app.use(errorHandler);
