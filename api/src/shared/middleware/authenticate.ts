import type { FastifyRequest, FastifyReply } from "fastify";

import { verifyToken } from "../jwt";

/**
 * Adjunta `request.user = { id, role }` si el header Authorization lleva un JWT válido.
 * No toca la base de datos.
 */
export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }

  const token = header.slice("Bearer ".length).trim();
  const { sub, role } = verifyToken(token);
  request.user = { id: sub, role };
}
