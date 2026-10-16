import type { FastifyReply, FastifyRequest } from "fastify";

import * as authService from "./auth.service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./auth.validator";

/** POST /auth/register */
export async function register(request: FastifyRequest, reply: FastifyReply) {
  const input = registerSchema.parse(request.body);
  const usuario = await authService.register(input, request.log);
  return reply.status(201).send(usuario);
}

/** POST /auth/verify */
export async function verifyEmail(request: FastifyRequest, reply: FastifyReply) {
  const input = verifyEmailSchema.parse(request.body);
  const result = await authService.verifyEmail(input);
  return reply.status(200).send(result);
}

/** POST /auth/resend */
export async function resendVerificationCode(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const input = resendSchema.parse(request.body);
  const result = await authService.resendVerificationCode(input, request.log);
  return reply.status(200).send(result);
}

/** POST /auth/login */
export async function login(request: FastifyRequest, reply: FastifyReply) {
  const input = loginSchema.parse(request.body);
  const result = await authService.login(input);
  return reply.status(200).send(result);
}

/** POST /auth/forgot-password */
export async function forgotPassword(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const input = forgotPasswordSchema.parse(request.body);
  const result = await authService.forgotPassword(input, request.log);
  return reply.status(200).send(result);
}

/** POST /auth/reset-password */
export async function resetPassword(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const input = resetPasswordSchema.parse(request.body);
  const result = await authService.resetPassword(input);
  return reply.status(200).send(result);
}

/** GET /auth/me (requiere JWT; `authenticate` rellena request.user) */
export async function me(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    throw Object.assign(new Error("No autenticado"), { statusCode: 401 });
  }
  const perfil = await authService.getMe(request.user.id);
  return reply.status(200).send(perfil);
}
