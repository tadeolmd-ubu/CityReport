import type { FastifyInstance } from "fastify";

import * as authController from "./auth.controller";

/**
 * Rutas de autenticación. Ver ARQUITECTURA §11.
 * - POST /auth/register -> crear cuenta y enviar código de verificación
 * - POST /auth/verify   -> validar código y verificar el correo
 * - POST /auth/resend   -> reenviar un código de verificación nuevo
 * - POST /auth/login    -> { token, user } (requiere correo verificado)
 */
export async function authRoutes(app: FastifyInstance) {
  app.post("/register", authController.register);
  app.post("/verify", authController.verifyEmail);
  app.post("/resend", authController.resendVerificationCode);
  app.post("/login", authController.login);
}
