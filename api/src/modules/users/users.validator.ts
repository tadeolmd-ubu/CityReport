import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Correo inválido");

// bcrypt solo usa los primeros 72 bytes; limitamos para evitar sorpresas.
const password = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(72);

export const roleEnum = z.enum(["CITIZEN", "WORKER", "GOVERNMENT"]);

/** POST /users/workers */
export const createWorkerSchema = z
  .object({
    fullName: z.string().trim().min(3, "El nombre es demasiado corto").max(120),
    email,
    password,
  })
  .strict();

/** GET /users?role= */
export const listUsersQuerySchema = z
  .object({ role: roleEnum.optional() })
  .strict();

/** /users/:id */
export const userParamsSchema = z.object({ id: z.string().uuid("ID inválido") });

/** PATCH /users/:id */
export const updateUserSchema = z.object({ activo: z.boolean() }).strict();

export type CreateWorkerInput = z.infer<typeof createWorkerSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
