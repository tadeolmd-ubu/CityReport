import type { FastifyInstance, FastifyRequest } from "fastify";

import { authenticate } from "../../shared/middleware/authenticate";
import { requireRole } from "../../shared/middleware/requireRole";
import {
  createArea,
  createCategory,
  listActiveAreas,
  listActiveCategories,
  listEstados,
  updateArea,
  updateCategory,
} from "./catalog.service";
import {
  catalogParamsSchema,
  createAreaSchema,
  createCategorySchema,
  listCategoriesQuerySchema,
  updateAreaSchema,
  updateCategorySchema,
} from "./catalog.validator";

function getActor(request: FastifyRequest) {
  if (!request.user) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }
  return request.user;
}

/**
 * Rutas de catálogos (áreas, categorías y estados).
 * - GET    /areas           (autenticado)  áreas activas
 * - POST   /areas           (GOVERNMENT)   alta de área
 * - PATCH  /areas/:id       (GOVERNMENT)   edición de área
 * - GET    /categories      (autenticado)  categorías activas, ?areaId=
 * - POST   /categories      (GOVERNMENT)   alta de categoría
 * - PATCH  /categories/:id  (GOVERNMENT)   edición de categoría
 * - GET    /estados         (autenticado)  catálogo de estados
 */
export async function catalogRoutes(app: FastifyInstance) {
  const authOnly = { preHandler: [authenticate] };
  const govtOnly = { preHandler: [authenticate, requireRole("GOVERNMENT")] };

  // ─── ÁREAS ─────────────────────────────────────────────
  app.get("/areas", authOnly, async (request) => {
    getActor(request);
    return listActiveAreas();
  });

  app.post("/areas", govtOnly, async (request, reply) => {
    const data = createAreaSchema.parse(request.body);
    const area = await createArea(data);
    return reply.status(201).send(area);
  });

  app.patch("/areas/:id", govtOnly, async (request) => {
    const { id } = catalogParamsSchema.parse(request.params);
    const data = updateAreaSchema.parse(request.body);
    return updateArea(id, data);
  });

  // ─── CATEGORÍAS ────────────────────────────────────────
  app.get("/categories", authOnly, async (request) => {
    getActor(request);
    const query = listCategoriesQuerySchema.parse(request.query);
    return listActiveCategories(query);
  });

  app.post("/categories", govtOnly, async (request, reply) => {
    const data = createCategorySchema.parse(request.body);
    const category = await createCategory(data);
    return reply.status(201).send(category);
  });

  app.patch("/categories/:id", govtOnly, async (request) => {
    const { id } = catalogParamsSchema.parse(request.params);
    const data = updateCategorySchema.parse(request.body);
    return updateCategory(id, data);
  });

  // ─── ESTADOS ───────────────────────────────────────────
  app.get("/estados", authOnly, async (request) => {
    getActor(request);
    return listEstados();
  });
}
