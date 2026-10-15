import assert from "node:assert/strict";
import { test } from "node:test";
import type { PrismaClient, Report, Role } from "@prisma/client";
import { canTransition, createReportService, toReport } from "../src/services/reports";

const citizen = "00000000-0000-4000-8000-000000000001";
const government = "00000000-0000-4000-8000-000000000002";
const worker = "00000000-0000-4000-8000-000000000003";
const otherWorker = "00000000-0000-4000-8000-000000000004";
const reportId = "00000000-0000-4000-8000-000000000005";
const input = { description: "Bache", photoUrl: "https://example.com/bache.jpg" };

function fixture() {
  const roles: Record<string, Role> = {
    [citizen]: "CITIZEN", [government]: "GOVERNMENT",
    [worker]: "WORKER", [otherWorker]: "WORKER",
  };
  let report: Report = {
    id: reportId, ...input, latitude: null, longitude: null, status: "PENDING",
    categoriaId: null, areaId: null,
    createdById: citizen, assignedToId: null, assignedAt: null,
    evidencePhotoUrl: null, resolutionNotes: null, resolvedAt: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"), updatedAt: new Date(),
  };
  let forceConflict = false;
  const fotos: Record<string, unknown>[] = [];
  const historial: Record<string, unknown>[] = [];
  const inactivos = new Set<string>();
  const tx = {
    user: { findUnique: async ({ where }: { where: { id: string } }) =>
      roles[where.id] ? { id: where.id, role: roles[where.id], activo: !inactivos.has(where.id) } : null },
    fotoReporte: { create: async ({ data }: { data: Record<string, unknown> }) => { fotos.push(data); return data; } },
    historialEstado: { create: async ({ data }: { data: Record<string, unknown> }) => { historial.push(data); return data; } },
    report: {
      create: async ({ data }: { data: Partial<Report> }) => (report = { ...report, ...data }),
      findUnique: async ({ where }: { where: { id: string } }) => where.id === report.id ? report : null,
      findUniqueOrThrow: async () => report,
      updateMany: async ({ where, data }: { where: Partial<Report>; data: Partial<Report> }) => {
        if (forceConflict || Object.entries(where).some(([key, value]) => report[key as keyof Report] !== value)) {
          return { count: 0 };
        }
        report = { ...report, ...data };
        return { count: 1 };
      },
    },
  };
  const db = {
    $transaction: async (callback: (client: typeof tx) => unknown, options: { isolationLevel: string }) => {
      assert.equal(options.isolationLevel, "Serializable");
      return callback(tx);
    },
  } as unknown as PrismaClient;
  return {
    service: createReportService(db), getReport: () => report, fotos, historial,
    desactivar: (id: string) => inactivos.add(id),
    conflict: () => { forceConflict = true; },
  };
}

test("solo permite las transiciones del MVP", () => {
  for (const from of ["PENDING", "ASSIGNED", "RESOLVED"] as const) {
    for (const to of ["PENDING", "ASSIGNED", "RESOLVED"] as const) {
      assert.equal(canTransition(from, to),
        (from === "PENDING" && to === "ASSIGNED") || (from === "ASSIGNED" && to === "RESOLVED"));
    }
  }
});

test("flujo completo y serialización de fechas", async () => {
  const { service, fotos, historial } = fixture();
  const created = await service.create(citizen, input);
  assert.equal(created.status, "PENDING");
  assert.equal(typeof created.createdAt, "string");
  const assigned = await service.assign(government, reportId, worker);
  assert.equal(assigned.assignedToId, worker);
  assert.equal(typeof assigned.assignedAt, "string");
  const resolved = await service.resolve(worker, reportId, { evidencePhotoUrl: "https://example.com/evidence.jpg" });
  assert.equal(resolved.status, "RESOLVED");
  assert.equal(typeof resolved.resolvedAt, "string");
  assert.equal("updatedAt" in resolved, false);
  assert.equal(fotos.length, 2);
  assert.equal(fotos[1].esEvidencia, true);
  assert.deepEqual(historial.map((cambio) => cambio.estadoNuevo), ["PENDING", "ASSIGNED", "RESOLVED"]);
  assert.deepEqual(historial.map((cambio) => cambio.identificadorAutor), [citizen, government, worker]);
});

test("valida coordenadas, contenido y campos no autorizados", async () => {
  for (const data of [
    { ...input, latitude: 5 }, { ...input, longitude: 5 },
    { ...input, latitude: 91, longitude: 0 }, { ...input, latitude: 0, longitude: -181 },
    { ...input, latitude: NaN, longitude: 0 }, { ...input, description: "x".repeat(2001) },
    { ...input, photoUrl: "no-url" }, { ...input, status: "RESOLVED" },
  ]) {
    await assert.rejects(fixture().service.create(citizen, data));
  }
  await fixture().service.create(citizen, { ...input, latitude: -90, longitude: 180 });
});

test("permite omitir la descripción y guarda texto vacío como null", async () => {
  for (const description of [undefined, "", "   "]) {
    const { service, getReport } = fixture();
    const result = await service.create(citizen, { photoUrl: input.photoUrl, description });
    assert.equal(getReport().description, null);
    assert.equal(result.description, "");
  }
});

test("impide operar con usuarios inactivos", async () => {
  const { service, desactivar } = fixture();
  desactivar(citizen);
  await assert.rejects(service.create(citizen, input), { statusCode: 403 });
  desactivar(government);
  await assert.rejects(service.assign(government, reportId, worker), { statusCode: 403 });
  const otra = fixture();
  otra.desactivar(worker);
  await assert.rejects(otra.service.assign(government, reportId, worker), { statusCode: 400 });
  await assert.rejects(otra.service.resolve(worker, reportId, { evidencePhotoUrl: input.photoUrl }), { statusCode: 403 });
});

test("solo ciudadanos crean y solo gobierno asigna a trabajadores", async () => {
  const { service } = fixture();
  await assert.rejects(service.create(worker, input), { statusCode: 403 });
  await assert.rejects(service.assign(citizen, reportId, worker), { statusCode: 403 });
  await assert.rejects(service.assign(government, reportId, citizen), { statusCode: 400 });
  await assert.rejects(service.assign(government, otherWorker, worker), { statusCode: 404 });
});

test("no permite reasignar ni resolver sin evidencia o con otro trabajador", async () => {
  const { service } = fixture();
  await service.assign(government, reportId, worker);
  await assert.rejects(service.assign(government, reportId, otherWorker), { statusCode: 409 });
  await assert.rejects(service.resolve(worker, reportId, {}));
  await assert.rejects(service.resolve(worker, reportId, { evidencePhotoUrl: " " }));
  await assert.rejects(service.resolve(otherWorker, reportId, { evidencePhotoUrl: input.photoUrl }), { statusCode: 403 });
  await assert.rejects(service.resolve(government, reportId, { evidencePhotoUrl: input.photoUrl }), { statusCode: 403 });
  await service.resolve(worker, reportId, { evidencePhotoUrl: input.photoUrl });
  await assert.rejects(service.resolve(worker, reportId, { evidencePhotoUrl: input.photoUrl }), { statusCode: 409 });
});

test("detecta una actualización concurrente sin sobrescribirla", async () => {
  const { service, conflict, getReport, historial } = fixture();
  conflict();
  await assert.rejects(service.assign(government, reportId, worker), { statusCode: 409 });
  assert.equal(getReport().status, "PENDING");
  assert.equal(historial.length, 0);
});

test("serializa valores opcionales como null", () => {
  const dto = toReport(fixture().getReport());
  assert.equal(dto.assignedAt, null);
  assert.equal(dto.resolvedAt, null);
  assert.equal(dto.evidencePhotoUrl, null);
});
