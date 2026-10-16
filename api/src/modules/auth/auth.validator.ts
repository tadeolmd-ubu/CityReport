import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Correo inválido");

/** POST /auth/register (ver ARQUITECTURA §11). */
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, "El nombre es demasiado corto").max(120),
    email,
    // bcrypt solo usa los primeros 72 bytes; limitamos para evitar sorpresas.
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .max(72),
  })
  .strict();

/** POST /auth/verify */
export const verifyEmailSchema = z
  .object({
    email,
    code: z.string().trim().regex(/^\d{6}$/, "El código debe tener 6 dígitos"),
  })
  .strict();

/** POST /auth/resend */
export const resendSchema = z.object({ email }).strict();

/** POST /auth/login */
export const loginSchema = z
  .object({
    email,
    password: z.string().min(1, "La contraseña es obligatoria"),
  })
  .strict();

/** POST /auth/forgot-password */
export const forgotPasswordSchema = z.object({ email }).strict();

/** POST /auth/reset-password */
export const resetPasswordSchema = z
  .object({
    // El token es randomBytes(32) en hex: 64 caracteres.
    token: z.string().trim().regex(/^[a-f0-9]{64}$/, "Token inválido"),
    // Mismo límite que register: bcrypt solo usa los primeros 72 bytes.
    password: z
      .string()
      .min(8, "La contraseña debe tener al menos 8 caracteres")
      .max(72),
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;
export type ResendInput = z.infer<typeof resendSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
