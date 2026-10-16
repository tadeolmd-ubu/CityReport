import assert from "node:assert/strict";
import { afterEach, mock as nodeMock, test } from "node:test";
import Fastify from "fastify";
import { prisma } from "../../prisma";
import { registerErrorHandler } from "../../shared/middleware/errorHandler";
import { signToken } from "../../shared/jwt";
import type { Role } from "../../shared/types";
import { reportRoutes } from "./reports.routes";
import {
  assignReport,
  canTransition,
  createReport,
  getReportById,
  getReportHistory,
  getReportPhotos,
  listAssignedReports,
  listMyReports,
  resolveReport,
} from "./reports.service";
import {
  createReportSchema,
  listReportsQuerySchema,
  resolveReportSchema,
} from "./reports.validator";

const citizenId = "11111111-1111-4111-8111-111111111111";
const workerId = "22222222-2222-4222-8222-222222222222";
const governmentId = "33333333-3333-4333-8333-333333333333";
const reportId = "44444444-4444-4444-8444-444444444444";
const categoryId = "55555555-5555-4555-8555-555555555555";
const photoUrl = "https://example.com/photo.jpg";
const citizen = { id: citizenId, role: "CITIZEN" } as const;
const worker = { id: workerId, role: "WORKER" } as const;
const government = { id: governmentId, role: "GOVERNMENT" } as const;
const query = listReportsQuerySchema.parse({});

// Prisma usa proxies: node:test.mock.method no puede sustituir sus métodos.
// El tipo flexible se limita a esta frontera de dobles de prueba.
const restorers: Array<() => void> = [];
const mock = {
  method(
    target: object,
    key: string,
    implementation: (...args: any[]) => any = async () => null,
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(target, key);
    const fn = nodeMock.fn(implementation);
    Object.defineProperty(target, key, { value: fn, configurable: true, writable: true });
    restorers.push(() => {
      if (descriptor) Object.defineProperty(target, key, descriptor);
      else Reflect.deleteProperty(target, key);
    });
    return fn;
  },
};

function report(status: "PENDING" | "ASSIGNED" | "RESOLVED" = "PENDING") {
  return {
    id: reportId,
    description: null,
    photoUrl,
    latitude: null,
    longitude: null,
    status,
    categoriaId: null,
    areaId: null,
    createdById: citizenId,
    assignedToId: status === "PENDING" ? null : workerId,
    assignedAt: null,
    evidencePhotoUrl: null,
    resolutionNotes: null,
    resolvedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

// Se sustituye Prisma: estas pruebas no se conectan a una base de datos.
function mockTransaction() {
  mock.method(prisma, "$transaction", async (input: unknown) => {
    if (typeof input === "function") return input(prisma);
    if (Array.isArray(input)) return Promise.all(input);
    throw new Error("Transacción de prueba inválida");
  });
}

afterEach(() => {
  while (restorers.length) restorers.pop()!();
  nodeMock.restoreAll();
});

test("validaciones: foto HTTP(S), coordenadas completas y descripción opcional", () => {
  assert.equal(createReportSchema.safeParse({ photoUrl }).success, true);
  assert.equal(createReportSchema.safeParse({ photoUrl, description: " " }).success, true);
  for (const value of ["no-es-url", "ftp://example.com/photo.jpg", ""]) {
    assert.equal(createReportSchema.safeParse({ photoUrl: value }).success, false);
  }
  assert.equal(createReportSchema.safeParse({ photoUrl, latitude: 0 }).success, false);
  assert.equal(createReportSchema.safeParse({ photoUrl, latitude: 91, longitude: 0 }).success, false);
  assert.equal(createReportSchema.safeParse({ photoUrl, latitude: 0, longitude: 0 }).success, true);
  assert.equal(resolveReportSchema.safeParse({}).success, false);
});

test("validaciones: paginación, filtros y campos controlados por el servidor", () => {
  assert.deepEqual(query, { page: 1, limit: 20 });
  assert.deepEqual(listReportsQuerySchema.parse({ page: "2", limit: "10" }), { page: 2, limit: 10 });
  for (const input of [{ page: "0" }, { limit: "101" }, { page: "1.5" }, { status: "OTHER" }]) {
    assert.equal(listReportsQuerySchema.safeParse(input).success, false);
  }
  assert.deepEqual(createReportSchema.parse({ photoUrl, createdById: workerId, status: "RESOLVED" }), { photoUrl });
});

test("solo se permiten las transiciones del MVP", () => {
  assert.equal(canTransition("PENDING", "ASSIGNED"), true);
  assert.equal(canTransition("ASSIGNED", "RESOLVED"), true);
  assert.equal(canTransition("PENDING", "RESOLVED"), false);
  assert.equal(canTransition("ASSIGNED", "PENDING"), false);
  assert.equal(canTransition("RESOLVED", "ASSIGNED"), false);
});

test("crear guarda foto e historial y normaliza la descripción", async () => {
  mockTransaction();
  const create = mock.method(prisma.report, "create", async () => report());
  const result = await createReport({ photoUrl, description: " " }, citizenId);
  const args = create.mock.calls[0].arguments[0];
  assert.equal(args.data.createdById, citizenId);
  assert.equal(args.data.status, "PENDING");
  assert.equal(args.data.description, null);
  assert.deepEqual(args.data.fotos, { create: { direccionArchivo: photoUrl, esEvidencia: false } });
  assert.deepEqual(args.data.historial, { create: { estadoNuevo: "PENDING", identificadorAutor: citizenId } });
  assert.equal(result.description, "");
});

test("crear rechaza categoría inexistente, inactiva o con área inactiva", async () => {
  mockTransaction();
  const lookup = mock.method(prisma.categoria, "findUnique");
  for (const value of [null, { activa: false, area: { activa: true } }, { activa: true, area: { activa: false } }]) {
    lookup.mock.mockImplementation(async () => value);
    await assert.rejects(createReport({ photoUrl, categoriaId: categoryId }, citizenId), { code: "INVALID_INPUT" });
  }
});

test("crear obtiene el área de la categoría", async () => {
  mockTransaction();
  mock.method(prisma.categoria, "findUnique", async () => ({ activa: true, identificadorArea: categoryId, area: { activa: true } }));
  const create = mock.method(prisma.report, "create", async () => report());
  await createReport({ photoUrl, categoriaId: categoryId }, citizenId);
  assert.equal(create.mock.calls[0].arguments[0].data.areaId, categoryId);
});

test("listados limitan por creador o trabajador y aplican paginación", async () => {
  mockTransaction();
  const find = mock.method(prisma.report, "findMany", async () => [report()]);
  mock.method(prisma.report, "count", async () => 1);
  const result = await listMyReports({ ...query, page: 2, status: "PENDING" }, citizen);
  const args = find.mock.calls[0].arguments[0];
  assert.equal(args?.where?.createdById, citizenId);
  assert.equal(args?.where?.status, "PENDING");
  assert.equal(args?.skip, 20);
  assert.equal(result.data[0].description, "");
  assert.equal(result.total, 1);
  await listAssignedReports(query, worker);
  assert.equal(find.mock.calls[1].arguments[0]?.where?.assignedToId, workerId);
});

test("asignar exige gobierno, reporte pendiente y trabajador activo", async () => {
  await assert.rejects(assignReport(reportId, { assignedToId: workerId }, citizen), { code: "FORBIDDEN" });
  mockTransaction();
  const lookup = mock.method(prisma.report, "findUnique", async () => report("RESOLVED"));
  await assert.rejects(assignReport(reportId, { assignedToId: workerId }, government), { code: "CONFLICT" });
  lookup.mock.mockImplementation(async () => report());
  const workerLookup = mock.method(prisma.user, "findUnique");
  for (const value of [null, { role: "CITIZEN", activo: true }, { role: "WORKER", activo: false }]) {
    workerLookup.mock.mockImplementation(async () => value);
    await assert.rejects(assignReport(reportId, { assignedToId: workerId }, government), { code: "INVALID_INPUT" });
  }
});

test("asignar actualiza condicionalmente y registra autor del cambio", async () => {
  mockTransaction();
  mock.method(prisma.report, "findUnique", async () => report());
  mock.method(prisma.user, "findUnique", async () => ({ role: "WORKER", activo: true }));
  const update = mock.method(prisma.report, "updateMany", async () => ({ count: 1 }));
  const history = mock.method(prisma.historialEstado, "create", async () => ({}));
  mock.method(prisma.report, "findUniqueOrThrow", async () => report("ASSIGNED"));
  const result = await assignReport(reportId, { assignedToId: workerId }, government);
  assert.equal(result.status, "ASSIGNED");
  assert.deepEqual(update.mock.calls[0].arguments[0]?.where, { id: reportId, status: "PENDING" });
  assert.equal(history.mock.calls[0].arguments[0].data.identificadorAutor, governmentId);
  update.mock.mockImplementation(async () => ({ count: 0 }));
  await assert.rejects(assignReport(reportId, { assignedToId: workerId }, government), { code: "CONFLICT" });
  assert.equal(history.mock.callCount(), 1);
});

test("resolver exige trabajador asignado y estado ASSIGNED", async () => {
  await assert.rejects(resolveReport(reportId, { evidencePhotoUrl: photoUrl }, citizen), { code: "FORBIDDEN" });
  mockTransaction();
  const lookup = mock.method(prisma.report, "findUnique", async () => null);
  await assert.rejects(resolveReport(reportId, { evidencePhotoUrl: photoUrl }, worker), { code: "NOT_FOUND" });
  lookup.mock.mockImplementation(async () => ({ ...report("ASSIGNED"), assignedToId: citizenId }));
  await assert.rejects(resolveReport(reportId, { evidencePhotoUrl: photoUrl }, worker), { code: "FORBIDDEN" });
  lookup.mock.mockImplementation(async () => report("RESOLVED"));
  await assert.rejects(resolveReport(reportId, { evidencePhotoUrl: photoUrl }, worker), { code: "CONFLICT" });
});

test("resolver guarda evidencia e historial y detecta cambios simultáneos", async () => {
  mockTransaction();
  mock.method(prisma.report, "findUnique", async () => report("ASSIGNED"));
  const update = mock.method(prisma.report, "updateMany", async () => ({ count: 1 }));
  const photo = mock.method(prisma.fotoReporte, "create", async () => ({}));
  const history = mock.method(prisma.historialEstado, "create", async () => ({}));
  mock.method(prisma.report, "findUniqueOrThrow", async () => report("RESOLVED"));
  await resolveReport(reportId, { evidencePhotoUrl: photoUrl, resolutionNotes: "Listo" }, worker);
  assert.deepEqual(update.mock.calls[0].arguments[0]?.where, { id: reportId, status: "ASSIGNED", assignedToId: workerId });
  assert.equal(photo.mock.calls[0].arguments[0].data.esEvidencia, true);
  assert.equal(history.mock.calls[0].arguments[0].data.estadoNuevo, "RESOLVED");
  update.mock.mockImplementation(async () => ({ count: 0 }));
  await assert.rejects(resolveReport(reportId, { evidencePhotoUrl: photoUrl }, worker), { code: "CONFLICT" });
  assert.equal(photo.mock.callCount(), 1);
});

test("rutas: permisos, errores de validación y respuestas de dominio", async (t) => {
  const app = Fastify();
  t.after(() => app.close());
  registerErrorHandler(app);
  await app.register(reportRoutes, { prefix: "/reports" });

  // Tokens reales firmados con el secreto de prueba: authenticate valida claims.
  const ids: Record<Role, string> = { CITIZEN: citizenId, WORKER: workerId, GOVERNMENT: governmentId };
  const authHeaders = (role: Role) => ({ authorization: `Bearer ${signToken({ id: ids[role], role })}` });
  const headers = authHeaders("CITIZEN");

  assert.equal((await app.inject({ method: "POST", url: "/reports", payload: { photoUrl } })).statusCode, 401);
  assert.equal((await app.inject({ method: "GET", url: "/reports", headers })).statusCode, 403);
  const invalid = await app.inject({ method: "POST", url: "/reports", headers, payload: { photoUrl: "invalid" } });
  assert.equal(invalid.statusCode, 400);
  assert.ok(invalid.json().details.length > 0);
  assert.equal((await app.inject({ method: "GET", url: "/reports/mine?page=0", headers })).statusCode, 400);
  assert.equal((await app.inject({ method: "PATCH", url: "/reports/invalid/assign", headers: authHeaders("GOVERNMENT"), payload: { assignedToId: workerId } })).statusCode, 400);

  mockTransaction();
  mock.method(prisma.report, "create", async () => report());
  assert.equal((await app.inject({ method: "POST", url: "/reports", headers, payload: { photoUrl } })).statusCode, 201);
  mock.method(prisma.report, "findMany", async () => [report()]);
  mock.method(prisma.report, "count", async () => 1);
  for (const [url, role] of [["/reports/mine", "CITIZEN"], ["/reports", "GOVERNMENT"], ["/reports/assigned", "WORKER"]] as const) {
    const response = await app.inject({ method: "GET", url, headers: authHeaders(role) });
    assert.equal(response.statusCode, 200);
    assert.equal(response.json().total, 1);
  }

  const lookup = mock.method(prisma.report, "findUnique", async () => null);
  const resolveRequest = { method: "POST", url: `/reports/${reportId}/resolve`, headers: authHeaders("WORKER"), payload: { evidencePhotoUrl: photoUrl } } as const;
  assert.equal((await app.inject(resolveRequest)).statusCode, 404);
  lookup.mock.mockImplementation(async () => report("RESOLVED"));
  assert.equal((await app.inject(resolveRequest)).statusCode, 409);
  mock.method(prisma.categoria, "findUnique", async () => null);
  assert.equal((await app.inject({ method: "POST", url: "/reports", headers, payload: { photoUrl, categoriaId: categoryId } })).statusCode, 400);
});

test("detalle: permite dueño, gobierno y trabajador asignado", async () => {
  mock.method(prisma.report, "findUnique", async () => report("ASSIGNED"));

  for (const actor of [citizen, government, worker]) {
    const result = await getReportById(reportId, actor);
    assert.equal(result.id, reportId);
    assert.equal(result.description, "");
  }

  await assert.rejects(getReportById(reportId, { id: governmentId, role: "CITIZEN" }), { code: "FORBIDDEN" });
  await assert.rejects(getReportById(reportId, { id: governmentId, role: "WORKER" }), { code: "FORBIDDEN" });
});

test("historial: permite dueño y gobierno, no trabajador asignado", async () => {
  mock.method(prisma.report, "findUnique", async () => ({ ...report("ASSIGNED"), historial: [] }));

  for (const actor of [citizen, government]) {
    assert.deepEqual(await getReportHistory(reportId, actor), { data: [] });
  }

  await assert.rejects(getReportHistory(reportId, worker), { code: "FORBIDDEN" });
  await assert.rejects(getReportHistory(reportId, { id: workerId, role: "CITIZEN" }), { code: "FORBIDDEN" });
});

test("fotos: valida acceso y convierte BigInt a string", async () => {
  mock.method(prisma.report, "findUnique", async () => ({
    ...report("ASSIGNED"),
    fotos: [{
      identificador: categoryId,
      direccionArchivo: photoUrl,
      tipoContenido: "image/jpeg",
      tamanoBytes: BigInt(1024),
      esEvidencia: false,
      fechaCreacion: new Date(),
    }],
  }));

  for (const actor of [citizen, government, worker]) {
    const result = await getReportPhotos(reportId, actor);
    assert.equal(result.data[0].tamanoBytes, "1024");
    assert.doesNotThrow(() => JSON.stringify(result));
  }

  await assert.rejects(getReportPhotos(reportId, { id: governmentId, role: "WORKER" }), { code: "FORBIDDEN" });
});

test("consultas de reporte: devuelven NOT_FOUND si no existe", async () => {
  mock.method(prisma.report, "findUnique", async () => null);

  for (const read of [getReportById, getReportHistory, getReportPhotos]) {
    await assert.rejects(read(reportId, government), { code: "NOT_FOUND" });
  }
});

test("rutas: detalle, historial y fotos exigen autenticación y UUID válido", async (t) => {
  const app = Fastify();
  t.after(() => app.close());
  registerErrorHandler(app);
  await app.register(reportRoutes, { prefix: "/reports" });

  const headers = { authorization: `Bearer ${signToken({ id: citizenId, role: "CITIZEN" })}` };

  assert.equal((await app.inject({ method: "GET", url: `/reports/${reportId}` })).statusCode, 401);
  assert.equal((await app.inject({ method: "GET", url: "/reports/not-a-uuid", headers })).statusCode, 400);

  mock.method(prisma.report, "findUnique", async () => ({ ...report("ASSIGNED"), historial: [], fotos: [] }));
  for (const path of ["", "/history", "/photos"]) {
    const response = await app.inject({ method: "GET", url: `/reports/${reportId}${path}`, headers });
    assert.equal(response.statusCode, 200);
  }
});
