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
  const validationError = error instanceof ZodError;
  const transactionConflict = (error as { code?: string }).code === "P2034";
  const statusCode = validationError ? 400 : transactionConflict ? 409 : error.statusCode ?? 500;
  if (statusCode >= 500) reply.log.error(error);
  reply.status(statusCode).send({
    error: statusCode >= 500 ? "Error interno"
      : validationError ? "Datos de entrada inválidos"
      : transactionConflict ? "El reporte fue modificado; vuelve a intentarlo"
      : error.message,
  });
}

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler(errorHandler);
}
