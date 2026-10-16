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

type ReadableReport = {
  createdById: string;
  assignedToId: string | null;
};

function assertCanReadReport(
  report: ReadableReport,
  actor: Actor,
  allowAssignedWorker = true,
) {
  const isGovernment = actor.role === "GOVERNMENT";
  const isOwner = report.createdById === actor.id;
  const isAssignedWorker =
    allowAssignedWorker &&
    actor.role === "WORKER" &&
    report.assignedToId === actor.id;

  if (!isGovernment && !isOwner && !isAssignedWorker) {
    throw new ReportError(
      "No tienes permiso para consultar este reporte",
      "FORBIDDEN",
    );
  }
}

/** Usuario público que se expone en las respuestas de reportes (sin datos sensibles). */
export interface ReportUserSummary {
  id: string;
  fullName: string;
}

/** Detalle completo de un reporte: GET /reports/:id. */
export interface ReportDetail {
  id: string;
  description: string;
  photoUrl: string;
  latitude: number | null;
  longitude: number | null;
  status: ReportStatus;
  categoriaId: string | null;
  areaId: string | null;
  createdById: string;
  assignedToId: string | null;
  assignedAt: Date | null;
  evidencePhotoUrl: string | null;
  resolutionNotes: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: ReportUserSummary;
  assignedTo: ReportUserSummary | null;
  categoria: { identificador: string; nombre: string } | null;
  area: { identificador: string; nombre: string } | null;
  estadoActual: { codigo: ReportStatus; nombre: string };
}

// GET /reports/:id
export async function getReportById(
  id: string,
  actor: Actor,
): Promise<ReportDetail> {
  const report = await prisma.report.findUnique({
    where: { id },
    include: {
      createdBy: {
        select: {
          id: true,
          fullName: true,
        },
      },
      assignedTo: {
        select: {
          id: true,
          fullName: true,
        },
      },
      categoria: {
        select: {
          identificador: true,
          nombre: true,
        },
      },
      area: {
        select: {
          identificador: true,
          nombre: true,
        },
      },
      estadoActual: {
        select: {
          codigo: true,
          nombre: true,
        },
      },
    },
  });

  if (!report) {
    throw new ReportError("Reporte no encontrado", "NOT_FOUND");
  }

  assertCanReadReport(report, actor);

  return {
    ...report,
    description: report.description ?? "",
  };
}

/** Un cambio de estado del reporte: GET /reports/:id/history. */
export interface ReportHistoryEntry {
  identificador: string;
  estadoAnterior: ReportStatus | null;
  estadoNuevo: ReportStatus;
  comentario: string | null;
  fechaCreacion: Date;
  autor: (ReportUserSummary & { role: Role }) | null;
}

export interface ReportHistoryResponse {
  data: ReportHistoryEntry[];
}

// GET /reports/:id/history
export async function getReportHistory(
  id: string,
  actor: Actor,
): Promise<ReportHistoryResponse> {
  const report = await prisma.report.findUnique({
    where: { id },
    select: {
      createdById: true,
      assignedToId: true,
      historial: {
        orderBy: [{ fechaCreacion: "asc" }, { identificador: "asc" }],
        select: {
          identificador: true,
          estadoAnterior: true,
          estadoNuevo: true,
          comentario: true,
          fechaCreacion: true,
          autor: {
            select: {
              id: true,
              fullName: true,
              role: true,
            },
          },
        },
      },
    },
  });

  if (!report) {
    throw new ReportError("Reporte no encontrado", "NOT_FOUND");
  }

  // Estar asignado no concede acceso al historial.
  assertCanReadReport(report, actor, false);

  return {
    data: report.historial,
  };
}

/** Una foto del reporte: GET /reports/:id/photos. */
export interface ReportPhoto {
  identificador: string;
  direccionArchivo: string;
  tipoContenido: string | null;
  tamanoBytes: string | null;
  esEvidencia: boolean;
  fechaCreacion: Date;
}

export interface ReportPhotosResponse {
  data: ReportPhoto[];
}

// GET /reports/:id/photos
export async function getReportPhotos(
  id: string,
  actor: Actor,
): Promise<ReportPhotosResponse> {
  const report = await prisma.report.findUnique({
    where: { id },
    select: {
      createdById: true,
      assignedToId: true,
      fotos: {
        orderBy: [{ fechaCreacion: "asc" }, { identificador: "asc" }],
        select: {
          identificador: true,
          direccionArchivo: true,
          tipoContenido: true,
          tamanoBytes: true,
          esEvidencia: true,
          fechaCreacion: true,
        },
      },
    },
  });

  if (!report) {
    throw new ReportError("Reporte no encontrado", "NOT_FOUND");
  }

  assertCanReadReport(report, actor);

  return {
    data: report.fotos.map((foto) => ({
      ...foto,
      // Prisma devuelve BigInt; JSON no puede serializarlo directamente.
      tamanoBytes: foto.tamanoBytes?.toString() ?? null,
    })),
  };
}
