import type { ReportStatus } from "../../shared/types";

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

// TODO: validateAssign(report, actor, assignedToId) y resolve(report, actor, evidence).
