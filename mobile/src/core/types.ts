export type Role = "CITIZEN" | "WORKER" | "GOVERNMENT";
export type ReportStatus = "PENDING" | "ASSIGNED" | "RESOLVED";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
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

export interface LoginResponse {
  token: string;
  user: User;
}
