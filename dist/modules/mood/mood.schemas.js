import { z } from "zod";
export const MoodBodySchema = z.object({
    user_id: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    mood_score: z.number().int().min(1).max(5),
    mood_label: z.string().trim().max(255).optional().nullable(),
    notes: z.string().trim().max(10_000).optional().nullable(),
});
export const UpsertQuerySchema = z
    .object({ upsert: z.coerce.boolean().default(false) })
    .partial();
export const ListParamsSchema = z.object({ user_id: z.string().uuid() });
export const ListQuerySchema = z.object({
    from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    order: z.enum(["asc", "desc"]).default("desc"),
});
export const SummaryParamsSchema = z.object({ user_id: z.string().uuid() });
export const SummaryQuerySchema = z.object({
    range: z.enum(["week", "month"]).optional(),
    from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
});
