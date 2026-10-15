import type { FastifyReply, FastifyRequest } from "fastify";

import * as authService from "./auth.service";
import {
  loginSchema,
  registerSchema,
  resendSchema,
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
