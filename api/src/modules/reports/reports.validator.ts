import { z } from "zod";

const uuidSchema = z.uuid({
  error: "Debe ser un UUID válido",
});

const photoUrlSchema = z.url({
  error: "La foto debe tener una URL válida",
}).refine(
  (value) => /^https?:\/\//i.test(value),
  { error: "La URL debe usar HTTP o HTTPS" },
);

// Parámetros de /reports/:id/assign y /reports/:id/resolve
export const reportParamsSchema = z.object({
  id: uuidSchema,
});

// POST /reports
export const createReportSchema = z
  .object({
    description: z
      .string()
      .trim()
      .max(2000, "La descripción no puede superar los 2000 caracteres")
      .optional(),

    photoUrl: photoUrlSchema,

    latitude: z
      .number()
      .min(-90, "La latitud mínima es -90")
      .max(90, "La latitud máxima es 90")
      .optional(),

    longitude: z
      .number()
      .min(-180, "La longitud mínima es -180")
      .max(180, "La longitud máxima es 180")
      .optional(),

    categoriaId: uuidSchema.optional(),
  })
  .refine(
    (data) =>
      (data.latitude === undefined) === (data.longitude === undefined),
    {
      message: "Debes enviar latitud y longitud juntas",
      path: ["latitude"],
    },
  );

// GET /reports, /reports/mine y /reports/assigned
export const listReportsQuerySchema = z.object({
  status: z.enum(["PENDING", "ASSIGNED", "RESOLVED"]).optional(),
  categoriaId: uuidSchema.optional(),
  areaId: uuidSchema.optional(),

  page: z.coerce
    .number()
    .int("La página debe ser un entero")
    .min(1, "La página mínima es 1")
    .default(1),

  limit: z.coerce
    .number()
    .int("El límite debe ser un entero")
    .min(1, "El límite mínimo es 1")
    .max(100, "El límite máximo es 100")
    .default(20),
});

// PATCH /reports/:id/assign
export const assignReportSchema = z.object({
  assignedToId: uuidSchema,
});

// POST /reports/:id/resolve
export const resolveReportSchema = z.object({
  evidencePhotoUrl: photoUrlSchema,

  resolutionNotes: z
    .string()
    .trim()
    .min(1, "Las notas no pueden estar vacías")
    .max(2000, "Las notas no pueden superar los 2000 caracteres")
    .optional(),
});

// Tipos obtenidos de los esquemas
export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ListReportsQuery = z.infer<typeof listReportsQuerySchema>;
export type AssignReportInput = z.infer<typeof assignReportSchema>;
export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
export type ReportParams = z.infer<typeof reportParamsSchema>;
