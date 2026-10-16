import { z } from "zod";

const uuid = z.uuid({ error: "Debe ser un UUID válido" });
const nombre = z.string().trim().min(2, "El nombre es demasiado corto").max(120);
const descripcion = z.string().trim().max(500, "La descripción no puede superar los 500 caracteres").optional();

// /areas/:id, /categories/:id
export const catalogParamsSchema = z.object({ id: uuid });

// GET /categories?areaId=
export const listCategoriesQuerySchema = z
  .object({ areaId: uuid.optional() })
  .strict();

// POST /areas
export const createAreaSchema = z
  .object({ nombre, descripcion })
  .strict();

// PATCH /areas/:id — todos los campos opcionales
export const updateAreaSchema = z
  .object({
    nombre: nombre.optional(),
    descripcion: descripcion.optional(),
    activa: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    error: "Debes enviar al menos un campo",
  });

// POST /categories
export const createCategorySchema = z
  .object({ nombre, descripcion, areaId: uuid })
  .strict();

// PATCH /categories/:id
export const updateCategorySchema = z
  .object({
    nombre: nombre.optional(),
    descripcion: descripcion.optional(),
    activa: z.boolean().optional(),
    areaId: uuid.optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    error: "Debes enviar al menos un campo",
  });

export type CreateAreaInput = z.infer<typeof createAreaSchema>;
export type UpdateAreaInput = z.infer<typeof updateAreaSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type ListCategoriesQuery = z.infer<typeof listCategoriesQuerySchema>;
