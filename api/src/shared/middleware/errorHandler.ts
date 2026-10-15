import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Error único de la API: normaliza cualquier error a { error, statusCode }.
 * No toca la base de datos.
 */
export function errorHandler(
  error: FastifyError,
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const statusCode = (error as { statusCode?: number }).statusCode ?? 500;
  if (statusCode >= 500) reply.log.error(error);
  reply.status(statusCode).send({
    error: statusCode >= 500 ? "Error interno" : error.message,
  });
}

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler(errorHandler);
}
