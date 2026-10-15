import type { Role } from "./index";

/**
 * Aumenta Fastify para tipar `request.user` una sola vez.
 * `authenticate` lo rellena tras verificar el JWT; el resto de la app lo lee
 * sin casts. NO editar a mano `./index.ts`: lo regenera `npm run sync:types`.
 */
declare module "fastify" {
  interface FastifyRequest {
    user?: { id: string; role: Role };
  }
}
