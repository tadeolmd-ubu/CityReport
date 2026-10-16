import type { Report } from "./types";

/** Demo data used when the API is not reachable (frontend sketches, hackathon). */
export const mockReports: Report[] = [
  {
    id: "mock-1",
    description: "Bache en la avenida principal que bloquea medio carril bici",
    photoUrl: "https://picsum.photos/seed/pothole/800/600",
    latitude: 19.4326,
    longitude: -99.1332,
    status: "PENDING",
    createdById: "mock-citizen-1",
    assignedToId: null,
    assignedAt: null,
    evidencePhotoUrl: null,
    resolutionNotes: null,
    resolvedAt: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: "mock-2",
    description: "Luminaria descompuesta cerca del parque central, muy oscuro de noche",
    photoUrl: "https://picsum.photos/seed/streetlight/800/600",
    latitude: 19.4401,
    longitude: -99.1295,
    status: "ASSIGNED",
    createdById: "mock-citizen-2",
    assignedToId: "mock-worker-1",
    assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    evidencePhotoUrl: null,
    resolutionNotes: null,
    resolvedAt: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    id: "mock-3",
    description: "Bote de basura desbordado en la parada del camión, requiere limpieza",
    photoUrl: "https://picsum.photos/seed/trash/800/600",
    latitude: 19.4284,
    longitude: -99.1401,
    status: "RESOLVED",
    createdById: "mock-citizen-3",
    assignedToId: "mock-worker-2",
    assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    evidencePhotoUrl: "https://picsum.photos/seed/fixed/800/600",
    resolutionNotes: "Bote reemplazado y área limpiada.",
    resolvedAt: new Date(Date.now() - 1000 * 60 * 60 * 20).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: "mock-4",
    description: "Graffiti en la pared de la biblioteca comunitaria",
    photoUrl: "https://picsum.photos/seed/graffiti/800/600",
    latitude: 19.4361,
    longitude: -99.1503,
    status: "PENDING",
    createdById: "mock-citizen-1",
    assignedToId: null,
    assignedAt: null,
    evidencePhotoUrl: null,
    resolutionNotes: null,
    resolvedAt: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
  },
];

/** Demo response for login when the API is not reachable. */
export const mockLogin = {
  token: "mock-token",
  user: {
    id: "mock-government-1",
    fullName: "Gobierno de Ejemplo",
    email: "government@demo.com",
    role: "GOVERNMENT" as const,
  },
};

/** Find a demo report by id (detail screens without API). */
export function findMockReport(id: string): Report | undefined {
  return mockReports.find((r) => r.id === id);
}
