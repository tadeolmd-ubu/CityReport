import type { FastifyInstance } from "fastify";

/**
 * Rutas de autenticación. Ver ARQUITECTURA §11.
 * - POST /auth/register -> { token, user }
 * - POST /auth/login     -> { token, user }
 */
export async function authRoutes(app: FastifyInstance) {
  // TODO: validar body con zod, bcryptjs para el hash, firmar JWT con env.JWT_SECRET.
  app.log.warn("authRoutes: aún no implementadas");
}
