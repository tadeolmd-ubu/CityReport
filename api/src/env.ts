import "dotenv/config";
import { z } from "zod";

// Lectura y validación de variables de entorno. Si falta o está mal una variable,
// el proceso falla al arrancar con un mensaje claro (fail-fast).
const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url().optional(),
  PORT: z.coerce.number().default(3000),
  JWT_SECRET: z.string().min(16),

  // Supabase (solo Storage de fotos). Opcional: aún no se usa en el código, así
  // que la API debe poder arrancar sin estos valores.
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET: z.string().default("report-photos"),

  // Resend (envío de correo). Opcional para poder arrancar sin configurarlo:
  // si falta la API key, el mail se loguea en dev en lugar de fallar el registro.
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().default("CityReport <onboarding@resend.dev>"),
  // Plan free de Resend: solo puedes enviar a tu propio correo verificado.
  // Si se define, todos los correos van a esta dirección (útil para probar el flujo).
  VERIFICATION_EMAIL_OVERRIDE: z.string().email().optional(),

  // URL base del enlace de recuperación. La app móvil expone el esquema "mobile".
  // El token se agrega como query: `${PASSWORD_RESET_URL}?token=<token>`.
  PASSWORD_RESET_URL: z.string().default("mobile://reset-password"),
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
