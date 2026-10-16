import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";

import { registerErrorHandler } from "./shared/middleware/errorHandler";
import { authRoutes } from "./modules/auth/auth.routes";
import { catalogRoutes } from "./modules/catalog/catalog.routes";
import { reportRoutes } from "./modules/reports/reports.routes";
import { uploadRoutes } from "./modules/uploads/uploads.routes";
import { userRoutes } from "./modules/users/users.routes";

/**
 * Construye la app de Fastify con los plugins y módulos registrados.
 * Separado de index.ts para poder levantarla en tests sin abrir puerto.
 */
export async function buildApp() {
  const app = Fastify({ logger: true });

  registerErrorHandler(app);

  // @fastify/cors v11 solo permite GET,HEAD,POST por defecto: sin PATCH/PUT/DELETE
  // el preflight del navegador bloquea esas peticiones ("Failed to fetch" en web).
  await app.register(cors, {
    origin: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"],
  });
  await app.register(multipart);

  app.get("/health", async () => ({ ok: true }));

  // Módulos de la API (arquitectura modular): cada uno exporta su plugin de rutas.
  await app.register(authRoutes, { prefix: "/auth" });
  await app.register(reportRoutes, { prefix: "/reports" });
  await app.register(userRoutes, { prefix: "/users" });
  // Catálogos en la raíz: /areas, /categories, /estados (sin prefijo).
  await app.register(catalogRoutes);
  // Fotos en la raíz: POST /uploads y GET /files/:nombre (sin prefijo).
  await app.register(uploadRoutes);

  return app;
}
