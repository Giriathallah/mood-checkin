import { prisma } from "../../db/prisma.js";
import { bus } from "../../events/bus.js";
import { Prisma } from "@prisma/client";

export type CreateMoodInput = {
  user_id: string;
  date: string; // YYYY-MM-DD
  mood_score: number;
  mood_label?: string | null;
  notes?: string | null;
};

export async function createMood(input: CreateMoodInput, upsert = false) {
  const dateOnly = new Date(input.date + "T00:00:00.000Z");

  if (upsert) {
    const rec = await prisma.mood.upsert({
      where: { uniq_user_date: { user_id: input.user_id, date: dateOnly } },
      create: { ...input, date: dateOnly },
      update: {
        mood_score: input.mood_score,
        mood_label: input.mood_label,
        notes: input.notes,
      },
    });
    bus.emit("mood.created", rec);
    return rec;
  }

  const rec = await prisma.mood.create({ data: { ...input, date: dateOnly } });
  bus.emit("mood.created", rec);
  return rec;
}

export async function listMood(opts: {
  user_id: string;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  limit: number;
  offset: number;
  order: "asc" | "desc";
}) {
  const where: any = { user_id: opts.user_id };
  if (opts.from || opts.to) {
    where.date = {};
    if (opts.from) where.date.gte = new Date(opts.from + "T00:00:00.000Z");
    if (opts.to) where.date.lte = new Date(opts.to + "T00:00:00.000Z");
  }

  const [data, total] = await Promise.all([
    prisma.mood.findMany({
      where,
      orderBy: { date: opts.order },
      skip: opts.offset,
      take: opts.limit,
    }),
    prisma.mood.count({ where }),
  ]);

  return { data, total };
}

export async function summarizeMood(opts: {
  user_id: string;
  range?: "week" | "month";
  from?: string;
  to?: string;
}) {
  // 1) Pastikan bucket hanya 'week' | 'month'
  const bucket = opts.range === "week" ? "week" : "month";

  // 2) Bangun kondisi WHERE dengan aman (semua parameter di-bind)
  const conds: Prisma.Sql[] = [Prisma.sql`user_id = ${opts.user_id}`];

  if (opts.from) {
    const fromDate = new Date(opts.from + "T00:00:00.000Z");
    conds.push(Prisma.sql`date >= ${fromDate}::date`);
  }
  if (opts.to) {
    const toDate = new Date(opts.to + "T00:00:00.000Z");
    conds.push(Prisma.sql`date <= ${toDate}::date`);
  }

  // "x AND y AND z"
  const whereClause = Prisma.sql`${Prisma.join(conds, " AND ")}`;

  // 3) Susun ekspresi date_trunc sebagai Sql literal (tanpa Prisma.raw)
  const truncExpr =
    bucket === "week"
      ? Prisma.sql`date_trunc('week', date)`
      : Prisma.sql`date_trunc('month', date)`;

  // 4) Query summary (global)
  const summaryRows = await prisma.$queryRaw<
    Array<{
      avg_score: Prisma.Decimal | null;
      min_score: number | null;
      max_score: number | null;
      total_entries: bigint;
    }>
  >(Prisma.sql`
    SELECT
      AVG(mood_score)::numeric(10,2) AS avg_score,
      MIN(mood_score)               AS min_score,
      MAX(mood_score)               AS max_score,
      COUNT(*)::bigint              AS total_entries
    FROM "Mood"
    WHERE ${whereClause}
  `);

  // 5) Query buckets (per week/month)
  const buckets = await prisma.$queryRaw<
    Array<{ period: Date; avg_score: Prisma.Decimal | null; entries: bigint }>
  >(Prisma.sql`
    SELECT
      ${truncExpr}::date AS period,
      AVG(mood_score)::numeric(10,2) AS avg_score,
      COUNT(*)::bigint               AS entries
    FROM "Mood"
    WHERE ${whereClause}
    GROUP BY 1
    ORDER BY 1 ASC
  `);

  // 6) Normalisasi output
  const summary = summaryRows[0] ?? null;
  return {
    summary: summary
      ? {
          avg_score: summary.avg_score ? Number(summary.avg_score) : null,
          min_score: summary.min_score,
          max_score: summary.max_score,
          total_entries: Number(summary.total_entries ?? 0),
        }
      : null,
    buckets: buckets.map((b) => ({
      period: b.period,
      avg_score: b.avg_score ? Number(b.avg_score) : null,
      entries: Number(b.entries),
    })),
  };
}
