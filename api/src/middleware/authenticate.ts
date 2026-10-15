import type { FastifyRequest, FastifyReply } from "fastify";

/**
 * Adjunta `request.user = { id, role }` si el header Authorization lleva un JWT válido.
 * No toca la base de datos.
 */
export async function authenticate(request: FastifyRequest, _reply: FastifyReply) {
  const header = request.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }
  // TODO: verificar el JWT con env.JWT_SECRET y asignar request.user.
}
