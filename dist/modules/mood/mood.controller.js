import * as svc from "./mood.service.js";
export async function postMood(req, res) {
    const upsert = req.query?.upsert === "true";
    const rec = await svc.createMood(req.body, upsert);
    return res.status(upsert ? 200 : 201).json(rec);
}
export async function getMood(req, res) {
    const { user_id } = req.params;
    const { from, to, limit = 50, offset = 0, order = "desc" } = req.query;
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
export async function getSummary(req, res) {
    const { user_id } = req.params;
    const { range, from, to } = req.query;
    const payload = await svc.summarizeMood({ user_id, range, from, to });
    return res.json(payload);
}
