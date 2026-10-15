import type { FastifyInstance } from "fastify";

/**
 * Rutas de reportes. Ver ARQUITECTURA §11.
 * - POST  /reports                (CITIZEN)      crear reporte
 * - GET   /reports/mine           (CITIZEN)      mis reportes
 * - GET   /reports                (GOVERNMENT)   listar todos, con filtros
 * - PATCH /reports/:id/assign     (GOVERNMENT)   asignar a un trabajador
 * - GET   /reports/assigned       (WORKER)       mis asignaciones
 * - POST  /reports/:id/resolve    (WORKER)       subir evidencia y resolver
 *
 * Nota: las transiciones de estado (PENDING -> ASSIGNED -> RESOLVED) viven en
 * reports.service.ts, nunca dentro del handler.
 */
export async function reportRoutes(app: FastifyInstance) {
  // TODO: registrar los endpoints con requireRole correspondiente.
  app.log.warn("reportRoutes: aún no implementadas");
}
