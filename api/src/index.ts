import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import { registerErrorHandler } from "./middleware/errorHandler";

const app = Fastify({ logger: true });
registerErrorHandler(app);

async function main() {
  await app.register(cors, { origin: true });
  await app.register(multipart);

  app.get("/health", async () => ({ ok: true }));

  // Aquí se registran las rutas: auth, reports, users
  // await app.register(authRoutes, { prefix: "/auth" });
  // await app.register(reportRoutes, { prefix: "/reports" });
  // await app.register(userRoutes, { prefix: "/users" });

  await app.listen({
    port: Number(process.env.PORT ?? 3000),
    host: "0.0.0.0", // imprescindible para que el teléfono alcance la API
  });
}

main().catch((err) => {
  app.log.error(err);
  process.exit(1);
});
