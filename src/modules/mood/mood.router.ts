import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import {
  MoodBodySchema,
  ListParamsSchema,
  ListQuerySchema,
  SummaryParamsSchema,
  SummaryQuerySchema,
  UpsertQuerySchema,
} from "./mood.schemas.js";
import * as ctrl from "./mood.controller.js";

export const moodRouter = Router();

moodRouter.post(
  "/mood",
  validate({ body: MoodBodySchema, query: UpsertQuerySchema }),
  ctrl.postMood
);

moodRouter.get(
  "/mood/:user_id",
  validate({ params: ListParamsSchema, query: ListQuerySchema }),
  ctrl.getMood
);

moodRouter.get(
  "/summary/:user_id",
  validate({ params: SummaryParamsSchema, query: SummaryQuerySchema }),
  ctrl.getSummary
);
