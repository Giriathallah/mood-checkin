import { Request, Response } from "express";
import * as svc from "./mood.service.js";

export async function postMood(req: Request, res: Response) {
  const upsert = req.query?.upsert === "true";
  const rec = await svc.createMood(req.body, upsert);
  return res.status(upsert ? 200 : 201).json(rec);
}

export async function getMood(req: Request, res: Response) {
  const { user_id } = req.params as { user_id: string };
  const { from, to, limit = 50, offset = 0, order = "desc" } = req.query as any;
  const { data, total } = await svc.listMood({
    user_id,
    from,
    to,
    limit: Number(limit),
    offset: Number(offset),
    order,
  });
  return res.json({
    data,
    page: { limit: Number(limit), offset: Number(offset), total },
  });
}

export async function getSummary(req: Request, res: Response) {
  const { user_id } = req.params as { user_id: string };
  const { range, from, to } = req.query as any;
  const payload = await svc.summarizeMood({ user_id, range, from, to });
  return res.json(payload);
}
