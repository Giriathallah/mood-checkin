-- CreateTable
CREATE TABLE "Mood" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "mood_score" INTEGER NOT NULL,
    "mood_label" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Mood_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Mood_user_id_date_idx" ON "Mood"("user_id", "date" DESC);

-- CreateIndex
CREATE INDEX "Mood_created_at_idx" ON "Mood"("created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "Mood_user_id_date_key" ON "Mood"("user_id", "date");
