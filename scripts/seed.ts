import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";

const prisma = new PrismaClient();

async function main() {
  // buat dua user dummy
  const users = [randomUUID(), randomUUID()];

  // ambil tanggal hari ini
  const today = new Date();
  const days = 7; // isi data 7 hari terakhir

  for (const user of users) {
    for (let i = 0; i < days; i++) {
      const date = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate() - i
        )
      );
      await prisma.mood.upsert({
        where: { uniq_user_date: { user_id: user, date } },
        create: {
          user_id: user,
          date,
          mood_score: (i % 5) + 1,
          mood_label: ["sad", "neutral", "calm", "happy", "excited"][i % 5],
          notes: `auto-seed for ${user}`,
        },
        update: {
          mood_score: (i % 5) + 1,
          mood_label: ["sad", "neutral", "calm", "happy", "excited"][i % 5],
        },
      });
    }
  }

  console.log("✅ Seed complete for users:", users);
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
