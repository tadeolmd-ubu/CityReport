import assert from "node:assert/strict";
import { test } from "node:test";
import Fastify from "fastify";
import { z } from "zod";
import { registerErrorHandler } from "../src/middleware/errorHandler";

test("devuelve 400 para validación y 409 para conflictos Serializable", async (t) => {
  const app = Fastify();
  t.after(() => app.close());
  registerErrorHandler(app);
  app.get("/invalid", async () => z.string().parse(123));
  app.get("/conflict", async () => {
    throw Object.assign(new Error("database details"), { code: "P2034" });
  });
  const invalid = await app.inject({ method: "GET", url: "/invalid" });
  assert.equal(invalid.statusCode, 400);
  const conflict = await app.inject({ method: "GET", url: "/conflict" });
  assert.equal(conflict.statusCode, 409);
  assert.equal(conflict.body.includes("database details"), false);
});
