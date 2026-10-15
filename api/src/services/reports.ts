import type { PrismaClient, Report as DatabaseReport } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../prisma";
import type { Report, ReportStatus } from "../types";

/**
 * Reglas de dominio de los reportes (ARQUITECTURA §7.7).
 * Este módulo no debe saber nada de HTTP: solo reglas y acceso a datos vía prisma.
 *
 * - PENDING  -> ASSIGNED : solo rol GOVERNMENT, exige assignedToId de tipo WORKER.
 * - ASSIGNED -> RESOLVED : solo el trabajador asignado, exige evidencePhotoUrl.
 * - No se puede volver a PENDING una vez asignado (decisión del MVP).
 */

export const ALLOWED_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  PENDING: ["ASSIGNED"],
  ASSIGNED: ["RESOLVED"],
  RESOLVED: [],
};

export function canTransition(from: ReportStatus, to: ReportStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

const idSchema = z.string().uuid();
const createSchema = z.object({
  description: z.string().trim().max(2000).optional(),
  photoUrl: z.string().trim().url(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
}).strict().refine(
  (input) => (input.latitude === undefined) === (input.longitude === undefined),
  "Latitud y longitud deben enviarse juntas",
);
const resolutionSchema = z.object({
  evidencePhotoUrl: z.string().trim().url(),
  resolutionNotes: z.string().trim().min(1).optional(),
}).strict();

function fail(message: string, statusCode: number): never {
  throw Object.assign(new Error(message), { statusCode });
}

// El contrato HTTP usa fechas ISO, no objetos Date de Prisma.
export function toReport(report: DatabaseReport): Report {
  return {
    id: report.id,
    // Conservar el contrato de respuesta existente aunque la columna admita NULL.
    description: report.description ?? "",
    photoUrl: report.photoUrl,
    latitude: report.latitude,
    longitude: report.longitude,
    status: report.status,
    createdById: report.createdById,
    assignedToId: report.assignedToId,
    assignedAt: report.assignedAt?.toISOString() ?? null,
    evidencePhotoUrl: report.evidencePhotoUrl,
    resolutionNotes: report.resolutionNotes,
    resolvedAt: report.resolvedAt?.toISOString() ?? null,
    createdAt: report.createdAt.toISOString(),
  };
}

// actorId debe proceder de la sesión autenticada, nunca del cuerpo de la petición.
export function createReportService(db: PrismaClient = prisma) {
  return {
    async create(actorId: string, input: unknown): Promise<Report> {
      const id = idSchema.parse(actorId);
      const data = createSchema.parse(input);
      return db.$transaction(async (tx) => {
        const actor = await tx.user.findUnique({ where: { id } });
        if (actor?.role !== "CITIZEN" || actor.activo === false) fail("Solo un ciudadano activo puede crear reportes", 403);
        const report = await tx.report.create({
          data: { ...data, description: data.description || null, createdById: id },
        });
        await tx.fotoReporte.create({
          data: { identificadorReporte: report.id, direccionArchivo: data.photoUrl },
        });
        await tx.historialEstado.create({
          data: { identificadorReporte: report.id, estadoNuevo: "PENDING", identificadorAutor: id },
        });
        return toReport(report);
      }, { isolationLevel: "Serializable" });
    },

    async assign(actorId: string, reportId: string, workerId: string): Promise<Report> {
      const id = idSchema.parse(actorId);
      const target = idSchema.parse(reportId);
      const worker = idSchema.parse(workerId);
      return db.$transaction(async (tx) => {
        const actor = await tx.user.findUnique({ where: { id } });
        if (actor?.role !== "GOVERNMENT" || actor.activo === false) fail("Solo el gobierno activo puede asignar reportes", 403);
        const assignee = await tx.user.findUnique({ where: { id: worker } });
        if (assignee?.role !== "WORKER" || assignee.activo === false) fail("El destinatario debe ser un trabajador activo", 400);
        const report = await tx.report.findUnique({ where: { id: target } });
        if (!report) fail("Reporte no encontrado", 404);
        if (!canTransition(report.status, "ASSIGNED")) fail("El reporte no está pendiente", 409);
        const result = await tx.report.updateMany({
          where: { id: target, status: "PENDING" },
          data: { status: "ASSIGNED", assignedToId: worker, assignedAt: new Date() },
        });
        if (result.count !== 1) fail("El reporte ya fue modificado", 409);
        await tx.historialEstado.create({
          data: {
            identificadorReporte: target, estadoAnterior: "PENDING",
            estadoNuevo: "ASSIGNED", identificadorAutor: id,
          },
        });
        return toReport(await tx.report.findUniqueOrThrow({ where: { id: target } }));
      }, { isolationLevel: "Serializable" });
    },

    async resolve(actorId: string, reportId: string, input: unknown): Promise<Report> {
      const id = idSchema.parse(actorId);
      const target = idSchema.parse(reportId);
      const data = resolutionSchema.parse(input);
      return db.$transaction(async (tx) => {
        const actor = await tx.user.findUnique({ where: { id } });
        if (actor?.role !== "WORKER" || actor.activo === false) fail("Solo un trabajador activo puede resolver reportes", 403);
        const report = await tx.report.findUnique({ where: { id: target } });
        if (!report) fail("Reporte no encontrado", 404);
        if (report.assignedToId !== id) fail("El reporte pertenece a otro trabajador", 403);
        if (!canTransition(report.status, "RESOLVED")) fail("El reporte no está asignado", 409);
        const result = await tx.report.updateMany({
          where: { id: target, status: "ASSIGNED", assignedToId: id },
          data: { ...data, status: "RESOLVED", resolvedAt: new Date() },
        });
        if (result.count !== 1) fail("El reporte ya fue modificado", 409);
        await tx.fotoReporte.create({
          data: { identificadorReporte: target, direccionArchivo: data.evidencePhotoUrl, esEvidencia: true },
        });
        await tx.historialEstado.create({
          data: {
            identificadorReporte: target, estadoAnterior: "ASSIGNED", estadoNuevo: "RESOLVED",
            identificadorAutor: id, comentario: data.resolutionNotes,
          },
        });
        return toReport(await tx.report.findUniqueOrThrow({ where: { id: target } }));
      }, { isolationLevel: "Serializable" });
    },
  };
}
