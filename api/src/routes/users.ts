import type { FastifyInstance } from "fastify";

/**
 * Rutas de usuarios.
 * - GET /users/workers  (GOVERNMENT) listado de trabajadores para asignar reportes.
 */
export async function userRoutes(app: FastifyInstance) {
  // TODO
  app.log.warn("userRoutes: aún no implementadas");
}
