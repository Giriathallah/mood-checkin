import { z } from "zod";
const EnvSchema = z.object({
    NODE_ENV: z
        .enum(["development", "test", "production"])
        .default("development"),
    PORT: z.coerce.number().default(4000),
    API_KEY: z.string().min(1),
    DATABASE_URL: z.string().url(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
});
// Load dotenv in dev/test only
if (process.env.NODE_ENV !== "production") {
    await import("dotenv").then((d) => d.config());
}
export const env = EnvSchema.parse(process.env);
export const corsOrigins = env.CORS_ORIGINS.split(",").map((s) => s.trim());
