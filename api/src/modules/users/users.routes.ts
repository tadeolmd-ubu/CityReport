import type { FastifyInstance, FastifyRequest } from "fastify";

import { authenticate } from "../../shared/middleware/authenticate";
import { requireRole } from "../../shared/middleware/requireRole";
import {
  createWorker,
  getUserById,
  listUsers,
  listWorkers,
  setUserActive,
} from "./users.service";
import {
  createWorkerSchema,
  listUsersQuerySchema,
  updateUserSchema,
  userParamsSchema,
} from "./users.validator";

function getActor(request: FastifyRequest) {
  if (!request.user) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }
  return request.user;
}

/**
 * Rutas de usuarios (solo GOVERNMENT). Ver ARQUITECTURA §11.
 * - GET   /users/workers  listar trabajadores activos (selector de asignación)
 * - POST  /users/workers  crear cuenta de trabajador
 * - GET   /users?role=    listado general, filtro opcional por rol
 * - GET   /users/:id      detalle de un usuario
 * - PATCH /users/:id      activar/desactivar cuenta
 */
export async function userRoutes(app: FastifyInstance) {
  const govtOnly = { preHandler: [authenticate, requireRole("GOVERNMENT")] };

  // Fastify prioriza la ruta estática /workers sobre /:id, no hay conflicto.
  app.get("/workers", govtOnly, async () => listWorkers());

  app.post("/workers", govtOnly, async (request, reply) => {
    const data = createWorkerSchema.parse(request.body);
    const worker = await createWorker(data);
    return reply.status(201).send(worker);
  });

  app.get("/", govtOnly, async (request) => {
    const query = listUsersQuerySchema.parse(request.query);
    return listUsers(query);
  });

  app.get("/:id", govtOnly, async (request) => {
    const { id } = userParamsSchema.parse(request.params);
    return getUserById(id);
  });

  app.patch("/:id", govtOnly, async (request) => {
    const { id } = userParamsSchema.parse(request.params);
    const data = updateUserSchema.parse(request.body);
    return setUserActive(id, data, getActor(request).id);
  });
}
