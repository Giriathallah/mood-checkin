import { Router } from "express";
import { moodRouter } from "../modules/mood/mood.router.js";

export const api = Router();
api.use(moodRouter);
