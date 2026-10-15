import { prisma } from "../../prisma";
import type { Prisma } from "@prisma/client";
import type { ReportStatus, Role } from "../../shared/types";
import type {
  AssignReportInput,
  CreateReportInput,
  ListReportsQuery,
  ResolveReportInput,
} from "./reports.validator";

export const ALLOWED_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  PENDING: ["ASSIGNED"],
  ASSIGNED: ["RESOLVED"],
  RESOLVED: [],
};

export function canTransition(from: ReportStatus, to: ReportStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export class ReportError extends Error {
  constructor(
    message: string,
    public readonly code: "INVALID_INPUT" | "NOT_FOUND" | "FORBIDDEN" | "CONFLICT",
  ) {
    super(message);
    this.name = "ReportError";
  }
}

export class InvalidReportCategoryError extends ReportError {
  constructor() {
    super("La categoría o su área no existe o está inactiva", "INVALID_INPUT");
    this.name = "InvalidReportCategoryError";
  }
}

export async function createReport(
  data: CreateReportInput,
  createdById: string,
) {
  return prisma.$transaction(async (tx) => {
    let areaId: string | undefined;

    if (data.categoriaId) {
      const categoria = await tx.categoria.findUnique({
        where: {
          identificador: data.categoriaId,
        },
        select: {
          activa: true,
          identificadorArea: true,
          area: {
            select: {
              activa: true,
            },
          },
        },
      });

      if (!categoria || !categoria.activa || !categoria.area.activa) {
        throw new InvalidReportCategoryError();
      }

      areaId = categoria.identificadorArea;
    }

    const report = await tx.report.create({
      data: {
        description: data.description?.trim() || null,
        photoUrl: data.photoUrl,
        latitude: data.latitude,
        longitude: data.longitude,
        categoriaId: data.categoriaId,
        areaId,
        createdById,
        status: "PENDING",
        fotos: {
          create: { direccionArchivo: data.photoUrl, esEvidencia: false },
        },
        historial: {
          create: {
            estadoNuevo: "PENDING",
            identificadorAutor: createdById,
          },
        },
      },
    });
    return { ...report, description: report.description ?? "" };
  });
}

type Actor = { id: string; role: Role };

function requireActorRole(actor: Actor, role: Role) {
  if (actor.role !== role) {
    throw new ReportError("No autorizado", "FORBIDDEN");
  }
}

async function listReports(
  query: ListReportsQuery,
  scope: Prisma.ReportWhereInput,
) {
  const where: Prisma.ReportWhereInput = {
    status: query.status,
    categoriaId: query.categoriaId,
    areaId: query.areaId,
    ...scope,
  };
  const [reports, total] = await prisma.$transaction([
    prisma.report.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.report.count({ where }),
  ]);

  return {
    data: reports.map((report) => ({
      ...report,
      description: report.description ?? "",
    })),
    total,
    page: query.page,
    limit: query.limit,
  };
}

export function listMyReports(query: ListReportsQuery, actor: Actor) {
  requireActorRole(actor, "CITIZEN");
  return listReports(query, { createdById: actor.id });
}

export function listAllReports(query: ListReportsQuery, actor: Actor) {
  requireActorRole(actor, "GOVERNMENT");
  return listReports(query, {});
}

export function listAssignedReports(query: ListReportsQuery, actor: Actor) {
  requireActorRole(actor, "WORKER");
  return listReports(query, { assignedToId: actor.id });
}

export async function assignReport(
  id: string,
  data: AssignReportInput,
  actor: Actor,
) {
  requireActorRole(actor, "GOVERNMENT");

  return prisma.$transaction(async (tx) => {
    const report = await tx.report.findUnique({ where: { id } });
    if (!report) {
      throw new ReportError("Reporte no encontrado", "NOT_FOUND");
    }
    if (!canTransition(report.status, "ASSIGNED")) {
      throw new ReportError("Solo se pueden asignar reportes pendientes", "CONFLICT");
    }

    const worker = await tx.user.findUnique({
      where: { id: data.assignedToId },
      select: { role: true, activo: true },
    });
    if (!worker || worker.role !== "WORKER" || !worker.activo) {
      throw new ReportError("El asignado debe ser un trabajador activo", "INVALID_INPUT");
    }

    const updated = await tx.report.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: "ASSIGNED",
        assignedToId: data.assignedToId,
        assignedAt: new Date(),
      },
    });
    if (updated.count !== 1) {
      throw new ReportError("El reporte cambió de estado; vuelve a consultarlo", "CONFLICT");
    }

    await tx.historialEstado.create({
      data: {
        identificadorReporte: id,
        estadoAnterior: "PENDING",
        estadoNuevo: "ASSIGNED",
        identificadorAutor: actor.id,
      },
    });
    const result = await tx.report.findUniqueOrThrow({ where: { id } });
    return { ...result, description: result.description ?? "" };
  });
}

export async function resolveReport(
  id: string,
  data: ResolveReportInput,
  actor: Actor,
) {
  requireActorRole(actor, "WORKER");

  return prisma.$transaction(async (tx) => {
    const report = await tx.report.findUnique({ where: { id } });
    if (!report) {
      throw new ReportError("Reporte no encontrado", "NOT_FOUND");
    }
    if (report.assignedToId !== actor.id) {
      throw new ReportError("Solo el trabajador asignado puede resolver el reporte", "FORBIDDEN");
    }
    if (!canTransition(report.status, "RESOLVED")) {
      throw new ReportError("Solo se pueden resolver reportes asignados", "CONFLICT");
    }

    const updated = await tx.report.updateMany({
      where: { id, status: "ASSIGNED", assignedToId: actor.id },
      data: {
        status: "RESOLVED",
        evidencePhotoUrl: data.evidencePhotoUrl,
        resolutionNotes: data.resolutionNotes,
        resolvedAt: new Date(),
      },
    });
    if (updated.count !== 1) {
      throw new ReportError("El reporte cambió; vuelve a consultarlo", "CONFLICT");
    }

    await tx.fotoReporte.create({
      data: {
        identificadorReporte: id,
        direccionArchivo: data.evidencePhotoUrl,
        esEvidencia: true,
      },
    });
    await tx.historialEstado.create({
      data: {
        identificadorReporte: id,
        estadoAnterior: "ASSIGNED",
        estadoNuevo: "RESOLVED",
        identificadorAutor: actor.id,
        comentario: data.resolutionNotes,
      },
    });
    const result = await tx.report.findUniqueOrThrow({ where: { id } });
    return { ...result, description: result.description ?? "" };
  });
}
