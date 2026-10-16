import type { FastifyInstance } from "fastify";

import { authenticate } from "../../shared/middleware/authenticate";
import * as authController from "./auth.controller";

/**
 * Rutas de autenticación. Ver ARQUITECTURA §11.
 * - POST /auth/register -> crear cuenta y enviar código de verificación
 * - POST /auth/verify   -> validar código y verificar el correo
 * - POST /auth/resend   -> reenviar un código de verificación nuevo
 * - POST /auth/login    -> { token, user } (requiere correo verificado)
 * - POST /auth/forgot-password -> enviar enlace de recuperación (respuesta genérica)
 * - POST /auth/reset-password  -> consumir token y cambiar la contraseña
 * - GET  /auth/me              -> perfil del usuario autenticado
 */
export async function authRoutes(app: FastifyInstance) {
  app.post("/register", authController.register);
  app.post("/verify", authController.verifyEmail);
  app.post("/resend", authController.resendVerificationCode);
  app.post("/login", authController.login);
  app.post("/forgot-password", authController.forgotPassword);
  app.post("/reset-password", authController.resetPassword);
  app.get("/me", { preHandler: [authenticate] }, authController.me);
}
