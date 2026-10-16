import { Platform } from "react-native";

import { api } from "./client";
import type {
  AdminUser,
  CreateWorkerInput,
  LoginResponse,
  RegisterInput,
  Report,
  ReportStatus,
  Role,
} from "@/core/types";

/**
 * Contrato tipado de la API real (Fastify). Los endpoints de listado devuelven
 * un sobre paginado `{ data, total, page, limit }`; el resto devuelve el recurso
 * directo. Los tipos de detalle/historial/fotos/catálogo no viven en
 * `@/core/types` (ese archivo se autogenera desde `contracts/types.ts`), por eso
 * se declaran aquí.
 */

// ─── Formas de respuesta ─────────────────────────────────────────────

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

/** Usuario público resumido que la API incluye en reportes. */
export interface ReportUserSummary {
  id: string;
  fullName: string;
}

/** GET /reports/:id */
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
  assignedAt: string | null;
  evidencePhotoUrl: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: ReportUserSummary;
  assignedTo: ReportUserSummary | null;
  categoria: { identificador: string; nombre: string } | null;
  area: { identificador: string; nombre: string } | null;
  estadoActual: { codigo: ReportStatus; nombre: string };
}

/** Un cambio de estado: GET /reports/:id/history */
export interface ReportHistoryEntry {
  identificador: string;
  estadoAnterior: ReportStatus | null;
  estadoNuevo: ReportStatus;
  comentario: string | null;
  fechaCreacion: string;
  autor: (ReportUserSummary & { role: Role }) | null;
}

/** Una foto: GET /reports/:id/photos */
export interface ReportPhoto {
  identificador: string;
  direccionArchivo: string;
  tipoContenido: string | null;
  tamanoBytes: string | null;
  esEvidencia: boolean;
  fechaCreacion: string;
}

/** GET /areas */
export interface Area {
  id: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
}

/** GET /categories */
export interface Categoria {
  id: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
  areaId: string;
}

/** GET /estados */
export interface Estado {
  codigo: ReportStatus;
  nombre: string;
  descripcion: string | null;
}

export interface CreateReportPayload {
  description?: string;
  photoUrl: string;
  latitude?: number;
  longitude?: number;
  categoriaId?: string;
}

export interface RegisteredUser {
  id: string;
  fullName: string;
  email: string;
  requiresVerification: true;
}

// ─── Autenticación ───────────────────────────────────────────────────

export function login(email: string, password: string) {
  return api<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(input: RegisterInput) {
  return api<RegisteredUser>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function verifyEmail(email: string, code: string) {
  return api<{ verified: true }>("/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code }),
  });
}

export function resendVerificationCode(email: string) {
  return api<{ sent: true }>("/auth/resend", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

// ─── Reportes ────────────────────────────────────────────────────────

export function listMyReports() {
  return api<Paginated<Report>>("/reports/mine");
}

export function listAllReports(status?: ReportStatus) {
  const query = status ? `?status=${status}` : "";
  return api<Paginated<Report>>(`/reports${query}`);
}

export function listAssignedReports() {
  return api<Paginated<Report>>("/reports/assigned");
}

export function getReport(id: string) {
  return api<ReportDetail>(`/reports/${id}`);
}

export function getReportHistory(id: string) {
  return api<{ data: ReportHistoryEntry[] }>(`/reports/${id}/history`);
}

export function getReportPhotos(id: string) {
  return api<{ data: ReportPhoto[] }>(`/reports/${id}/photos`);
}

export function createReport(payload: CreateReportPayload) {
  return api<Report>("/reports", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function assignReport(id: string, assignedToId: string) {
  return api<Report>(`/reports/${id}/assign`, {
    method: "PATCH",
    body: JSON.stringify({ assignedToId }),
  });
}

export function resolveReport(
  id: string,
  payload: { evidencePhotoUrl: string; resolutionNotes?: string },
) {
  return api<Report>(`/reports/${id}/resolve`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

// ─── Usuarios (GOVERNMENT) ───────────────────────────────────────────

export function listWorkers() {
  return api<AdminUser[]>("/users/workers");
}

export function createWorker(input: CreateWorkerInput) {
  return api<AdminUser>("/users/workers", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// ─── Fotos ───────────────────────────────────────────────────────────

/**
 * Foto lista para subir. Es compatible estructuralmente con `ImagePickerAsset`:
 * en web trae `file` (File) y en nativo basta con `uri`/`fileName`/`mimeType`.
 */
export interface UploadablePhoto {
  uri: string;
  fileName?: string | null;
  mimeType?: string | null;
  file?: unknown;
}

export interface UploadedPhoto {
  url: string;
  contentType: string;
  size: number;
}

/** Sube la imagen a la API y devuelve la URL real donde quedó guardada. */
export async function uploadPhoto(photo: UploadablePhoto) {
  const formData = new FormData();
  const name = photo.fileName ?? `foto-${Date.now()}.jpg`;

  if (Platform.OS === "web") {
    // En web el asset ya trae un File; el fetch del navegador lo acepta tal cual.
    const blob = (photo.file as Blob | undefined) ?? (await (await fetch(photo.uri)).blob());
    formData.append("file", blob, name);
  } else {
    // Ojo: el fetch de Expo SDK 57 NO acepta el clásico { uri, name, type } de
    // React Native ("Unsupported FormDataPart implementation"). Usamos el File de
    // expo-file-system, que implementa Blob y expone bytes()/name/type.
    const { File } = await import("expo-file-system");
    formData.append("file", new File(photo.uri) as unknown as Blob);
  }

  return api<UploadedPhoto>("/uploads", { method: "POST", body: formData });
}

// ─── Catálogos ───────────────────────────────────────────────────────

export function listAreas() {
  return api<Area[]>("/areas");
}

export function listCategories(areaId?: string) {
  const query = areaId ? `?areaId=${areaId}` : "";
  return api<Categoria[]>(`/categories${query}`);
}

export function listEstados() {
  return api<Estado[]>("/estados");
}
