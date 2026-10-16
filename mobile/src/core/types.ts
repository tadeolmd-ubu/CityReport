export type Role = "CITIZEN" | "WORKER" | "GOVERNMENT";
export type ReportStatus = "PENDING" | "ASSIGNED" | "RESOLVED";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

/** User listado por GOVERNMENT (GET/PATCH /users): incluye estado de la cuenta. */
export interface AdminUser extends User {
  activo: boolean;
  createdAt: string;
}

export interface Report {
  id: string;
  description: string;
  photoUrl: string;
  latitude: number | null;
  longitude: number | null;
  status: ReportStatus;
  createdById: string;
  assignedToId: string | null;
  assignedAt: string | null;
  evidencePhotoUrl: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface CreateReportInput {
  description?: string;
  photoUrl: string;
  latitude?: number;
  longitude?: number;
}

export interface LoginInput {
  email: string;
  password: string;
}

/** Payload to create an account. Registration always creates a CITIZEN. */
export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
}

/** Payload used by GOVERNMENT to create a WORKER account. */
export interface CreateWorkerInput {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

/** POST /auth/forgot-password: siempre responde igual (no revela si el correo existe). */
export interface ForgotPasswordResponse {
  sent: true;
}

/** POST /auth/reset-password: el token se consumió y la contraseña cambió. */
export interface ResetPasswordResponse {
  reset: true;
}
