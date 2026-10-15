import type { FastifyRequest, FastifyReply } from "fastify";
import type { Role } from "../types";

/**
 * Restringe un endpoint a los roles indicados. Debe usarse después de `authenticate`.
 */
export function requireRole(...roles: Role[]) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    const user = (request as { user?: { role: Role } }).user;
    if (!user || !roles.includes(user.role)) {
      throw Object.assign(new Error("No autorizado"), { statusCode: 403 });
    }
  };
}
