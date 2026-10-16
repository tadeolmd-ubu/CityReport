import type { FastifyInstance, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { authenticate } from "../../shared/middleware/authenticate";
import { requireRole } from "../../shared/middleware/requireRole";
import {
  assignReport,
  createReport,
  getReportById,
  getReportHistory,
  getReportPhotos,
  listAllReports,
  listAssignedReports,
  listMyReports,
  ReportError,
  resolveReport,
} from "./reports.service";
import {
  assignReportSchema,
  createReportSchema,
  listReportsQuerySchema,
  reportParamsSchema,
  resolveReportSchema,
} from "./reports.validator";

function getActor(request: FastifyRequest) {
  if (!request.user) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }
  return request.user;
}

/**
 * Rutas de reportes. Ver ARQUITECTURA §11.
 * - POST  /reports                (CITIZEN)      crear reporte
 * - GET   /reports/mine           (CITIZEN)      mis reportes
 * - GET   /reports                (GOVERNMENT)   listar todos, con filtros
 * - GET   /reports/:id            (dueño/GOV/WORKER asignado) detalle
 * - GET   /reports/:id/history    (dueño/GOV)    historial de estados
 * - GET   /reports/:id/photos     (dueño/GOV/WORKER asignado) fotos
 * - PATCH /reports/:id/assign     (GOVERNMENT)   asignar a un trabajador
 * - GET   /reports/assigned       (WORKER)       mis asignaciones
 * - POST  /reports/:id/resolve    (WORKER)       subir evidencia y resolver
 *
 * Nota: las transiciones de estado (PENDING -> ASSIGNED -> RESOLVED) viven en
 * reports.service.ts, nunca dentro del handler.
 */
export async function reportRoutes(app: FastifyInstance) {
  // Este manejador queda encapsulado en el módulo de reports.
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: "Datos del reporte inválidos",
        details: error.issues,
      });
    }
    if (error instanceof ReportError) {
      const statusCodes = {
        INVALID_INPUT: 400,
        NOT_FOUND: 404,
        FORBIDDEN: 403,
        CONFLICT: 409,
      } as const;
      return reply.status(statusCodes[error.code]).send({ error: error.message });
    }
    throw error;
  });

  app.post(
    "/",
    { preHandler: [authenticate, requireRole("CITIZEN")] },
    async (request, reply) => {
      const user = getActor(request);
      const data = createReportSchema.parse(request.body);
      const report = await createReport(data, user.id);
      return reply.status(201).send(report);
    },
  );

  app.get(
    "/mine",
    { preHandler: [authenticate, requireRole("CITIZEN")] },
    async (request) => {
      const query = listReportsQuerySchema.parse(request.query);
      return listMyReports(query, getActor(request));
    },
  );

  app.get(
    "/",
    { preHandler: [authenticate, requireRole("GOVERNMENT")] },
    async (request) => {
      const query = listReportsQuerySchema.parse(request.query);
      return listAllReports(query, getActor(request));
    },
  );

  app.get(
    "/assigned",
    { preHandler: [authenticate, requireRole("WORKER")] },
    async (request) => {
      const query = listReportsQuerySchema.parse(request.query);
      return listAssignedReports(query, getActor(request));
    },
  );

  // El control de acceso vive en el servicio (dueño, gobierno o trabajador asignado).
  app.get("/:id", { preHandler: [authenticate] }, async (request) => {
    const { id } = reportParamsSchema.parse(request.params);
    return getReportById(id, getActor(request));
  });

  app.get("/:id/history", { preHandler: [authenticate] }, async (request) => {
    const { id } = reportParamsSchema.parse(request.params);
    return getReportHistory(id, getActor(request));
  });

  app.get("/:id/photos", { preHandler: [authenticate] }, async (request) => {
    const { id } = reportParamsSchema.parse(request.params);
    return getReportPhotos(id, getActor(request));
  });

  app.patch(
    "/:id/assign",
    { preHandler: [authenticate, requireRole("GOVERNMENT")] },
    async (request) => {
      const { id } = reportParamsSchema.parse(request.params);
      const data = assignReportSchema.parse(request.body);
      return assignReport(id, data, getActor(request));
    },
  );

  app.post(
    "/:id/resolve",
    { preHandler: [authenticate, requireRole("WORKER")] },
    async (request) => {
      const { id } = reportParamsSchema.parse(request.params);
      const data = resolveReportSchema.parse(request.body);
      return resolveReport(id, data, getActor(request));
    },
  );
}
