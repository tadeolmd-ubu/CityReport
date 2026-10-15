import "dotenv/config";
import { z } from "zod";

// Lectura y validación de variables de entorno. Si falta o está mal una variable,
// el proceso falla al arrancar con un mensaje claro (fail-fast).
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),
  PORT: z.coerce.number().default(3000),
  JWT_SECRET: z.string().min(16),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  SUPABASE_STORAGE_BUCKET: z.string().default("report-photos"),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
