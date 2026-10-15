import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";

/**
 * Error único de la API: normaliza cualquier error a { error, statusCode }.
 * No toca la base de datos.
 */
export function errorHandler(
  error: FastifyError,
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  // Validación con zod => 400 con el primer mensaje útil.
  const invalidInput = error instanceof ZodError;
  const statusCode = invalidInput ? 400 : (error as { statusCode?: number }).statusCode ?? 500;
  if (statusCode >= 500) reply.log.error(error);
  reply.status(statusCode).send({
    error: invalidInput
      ? error.issues[0]?.message ?? "Datos de entrada inválidos"
      : statusCode >= 500
        ? "Error interno"
        : error.message,
  });
}

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler(errorHandler);
}
