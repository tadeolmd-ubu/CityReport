import { prisma } from "../../prisma";
import type {
  CreateAreaInput,
  CreateCategoryInput,
  ListCategoriesQuery,
  UpdateAreaInput,
  UpdateCategoryInput,
} from "./catalog.validator";

/**
 * Catálogos del sistema: áreas, categorías y estados.
 * Los modelos usan nombres de columna en español (identificador,
 * identificadorArea); la API los expone en camelCase (id, areaId).
 */

const areaSelect = {
  identificador: true,
  nombre: true,
  descripcion: true,
  activa: true,
} as const;

const categoriaSelect = {
  identificador: true,
  nombre: true,
  descripcion: true,
  activa: true,
  identificadorArea: true,
} as const;

type AreaRow = { identificador: string; nombre: string; descripcion: string | null; activa: boolean };
type CategoriaRow = AreaRow & { identificadorArea: string };

/** Serializa un área a la forma pública de la API. */
function aAreaPublica(row: AreaRow) {
  return {
    id: row.identificador,
    nombre: row.nombre,
    descripcion: row.descripcion,
    activa: row.activa,
  };
}

/** Serializa una categoría a la forma pública de la API. */
function aCategoriaPublica(row: CategoriaRow) {
  return {
    id: row.identificador,
    nombre: row.nombre,
    descripcion: row.descripcion,
    activa: row.activa,
    areaId: row.identificadorArea,
  };
}

/** Detecta la violación de unicidad de Prisma (P2002). */
function esViolacionUnica(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

/** Detecta el "registro no encontrado" de Prisma (P2025) en updates. */
function esRegistroInexistente(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2025"
  );
}

function areaNoEncontrada(): never {
  throw Object.assign(new Error("Área no encontrada"), { statusCode: 404 });
}

function categoriaNoEncontrada(): never {
  throw Object.assign(new Error("Categoría no encontrada"), { statusCode: 404 });
}

/**
 * Valida que un área exista y esté activa. Usado por alta/edición de
 * categorías para no colgar categorías de un área inexistente o dada de baja.
 */
async function assertAreaActiva(areaId: string): Promise<void> {
  const area = await prisma.area.findUnique({
    where: { identificador: areaId },
    select: { activa: true },
  });
  if (!area || !area.activa) {
    throw Object.assign(
      new Error("El área indicada no existe o está inactiva"),
      { statusCode: 400 },
    );
  }
}

// ─── ÁREAS ───────────────────────────────────────────────────────────

/** GET /areas — solo áreas activas. */
export async function listActiveAreas() {
  const areas = await prisma.area.findMany({
    where: { activa: true },
    select: areaSelect,
    orderBy: { nombre: "asc" },
  });
  return areas.map(aAreaPublica);
}

/** POST /areas — GOVERNMENT. */
export async function createArea(input: CreateAreaInput) {
  try {
    const area = await prisma.area.create({
      data: {
        nombre: input.nombre,
        descripcion: input.descripcion ?? null,
      },
      select: areaSelect,
    });
    return aAreaPublica(area);
  } catch (error) {
    if (esViolacionUnica(error)) {
      throw Object.assign(new Error("Ya existe un área con ese nombre"), {
        statusCode: 409,
      });
    }
    throw error;
  }
}

/** PATCH /areas/:id — GOVERNMENT. */
export async function updateArea(id: string, input: UpdateAreaInput) {
  try {
    const area = await prisma.area.update({
      where: { identificador: id },
      data: {
        nombre: input.nombre,
        descripcion: input.descripcion,
        activa: input.activa,
      },
      select: areaSelect,
    });
    return aAreaPublica(area);
  } catch (error) {
    if (esViolacionUnica(error)) {
      throw Object.assign(new Error("Ya existe un área con ese nombre"), {
        statusCode: 409,
      });
    }
    if (esRegistroInexistente(error)) areaNoEncontrada();
    throw error;
  }
}

// ─── CATEGORÍAS ──────────────────────────────────────────────────────

/** GET /categories?areaId= — categorías activas, con filtro opcional por área. */
export async function listActiveCategories(query: ListCategoriesQuery) {
  const categorias = await prisma.categoria.findMany({
    where: {
      activa: true,
      ...(query.areaId ? { identificadorArea: query.areaId } : {}),
    },
    select: categoriaSelect,
    orderBy: { nombre: "asc" },
  });
  return categorias.map(aCategoriaPublica);
}

/** POST /categories — GOVERNMENT. */
export async function createCategory(input: CreateCategoryInput) {
  await assertAreaActiva(input.areaId);

  try {
    const categoria = await prisma.categoria.create({
      data: {
        nombre: input.nombre,
        descripcion: input.descripcion ?? null,
        identificadorArea: input.areaId,
      },
      select: categoriaSelect,
    });
    return aCategoriaPublica(categoria);
  } catch (error) {
    if (esViolacionUnica(error)) {
      throw Object.assign(new Error("Ya existe una categoría con ese nombre"), {
        statusCode: 409,
      });
    }
    throw error;
  }
}

/** PATCH /categories/:id — GOVERNMENT. */
export async function updateCategory(id: string, input: UpdateCategoryInput) {
  if (input.areaId) {
    await assertAreaActiva(input.areaId);
  }

  try {
    const categoria = await prisma.categoria.update({
      where: { identificador: id },
      data: {
        nombre: input.nombre,
        descripcion: input.descripcion,
        activa: input.activa,
        ...(input.areaId ? { identificadorArea: input.areaId } : {}),
      },
      select: categoriaSelect,
    });
    return aCategoriaPublica(categoria);
  } catch (error) {
    if (esViolacionUnica(error)) {
      throw Object.assign(new Error("Ya existe una categoría con ese nombre"), {
        statusCode: 409,
      });
    }
    if (esRegistroInexistente(error)) categoriaNoEncontrada();
    throw error;
  }
}

// ─── ESTADOS ─────────────────────────────────────────────────────────

/** GET /estados — catálogo de estados del reporte. */
export async function listEstados() {
  return prisma.estado.findMany({
    orderBy: { identificador: "asc" },
    select: {
      codigo: true,
      nombre: true,
      descripcion: true,
    },
  });
}
