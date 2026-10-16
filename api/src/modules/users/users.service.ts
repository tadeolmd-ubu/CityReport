import bcrypt from "bcryptjs";

import { prisma } from "../../prisma";
import type { AdminUser } from "../../shared/types";
import type {
  CreateWorkerInput,
  ListUsersQuery,
  UpdateUserInput,
} from "./users.validator";

const BCRYPT_ROUNDS = 10;

/** Campos seguros para el panel de gobierno: nunca passwordHash. */
const userPublico = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  activo: true,
  createdAt: true,
} as const;

/** Fila de `userPublico`: Prisma devuelve createdAt como Date. */
type UsuarioRow = {
  id: string;
  fullName: string;
  email: string;
  role: AdminUser["role"];
  activo: boolean;
  createdAt: Date;
};

/** Serializa a ISO-8601 para cumplir el contrato AdminUser. */
function aAdminUser(usuario: UsuarioRow): AdminUser {
  return { ...usuario, createdAt: usuario.createdAt.toISOString() };
}

/** Detecta la violación de unicidad de Prisma (P2002) sin acoplarse a su tipo. */
function esViolacionUnica(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

/** GET /users/workers — solo trabajadores activos (los inactivos no se asignan). */
export async function listWorkers(): Promise<AdminUser[]> {
  const trabajadores = await prisma.user.findMany({
    where: { role: "WORKER", activo: true },
    select: userPublico,
    orderBy: { fullName: "asc" },
  });
  return trabajadores.map(aAdminUser);
}

/**
 * POST /users/workers — crea una cuenta WORKER por orden del gobierno.
 * emailVerificado = true: la crea el admin, no hace falta verificación
 * y el trabajador puede entrar de inmediato con la contraseña dada.
 */
export async function createWorker(
  input: CreateWorkerInput,
): Promise<AdminUser> {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const usuario = await prisma.user
    .create({
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        role: "WORKER",
        emailVerificado: true,
        activo: true,
      },
      select: userPublico,
    })
    .catch((error) => {
      // Carrera entre el chequeo y el create: el índice único manda (igual que en auth).
      if (esViolacionUnica(error)) {
        throw Object.assign(new Error("El correo ya está registrado"), {
          statusCode: 409,
        });
      }
      throw error;
    });

  return aAdminUser(usuario);
}

/** GET /users?role= — listado general para el panel de gobierno. */
export async function listUsers(query: ListUsersQuery): Promise<AdminUser[]> {
  const usuarios = await prisma.user.findMany({
    where: query.role ? { role: query.role } : {},
    select: userPublico,
    orderBy: { createdAt: "desc" },
  });
  return usuarios.map(aAdminUser);
}

/** GET /users/:id — detalle (incluye email y estado; solo GOVERNMENT llega aquí). */
export async function getUserById(id: string): Promise<AdminUser> {
  const usuario = await prisma.user.findUnique({
    where: { id },
    select: userPublico,
  });
  if (!usuario) {
    throw Object.assign(new Error("Usuario no encontrado"), { statusCode: 404 });
  }
  return aAdminUser(usuario);
}

/**
 * PATCH /users/:id — activar/desactivar cuenta.
 * Regla: el actor no puede desactivarse a sí mismo (se bloquearía solo).
 */
export async function setUserActive(
  id: string,
  input: UpdateUserInput,
  actorId: string,
): Promise<AdminUser> {
  if (id === actorId && !input.activo) {
    throw Object.assign(new Error("No puedes desactivar tu propia cuenta"), {
      statusCode: 400,
    });
  }

  try {
    const usuario = await prisma.user.update({
      where: { id },
      data: { activo: input.activo },
      select: userPublico,
    });
    return aAdminUser(usuario);
  } catch (error) {
    // update lanza P2025 si el id no existe.
    if (
      typeof error === "object" &&
      error !== null &&
      (error as { code?: string }).code === "P2025"
    ) {
      throw Object.assign(new Error("Usuario no encontrado"), {
        statusCode: 404,
      });
    }
    throw error;
  }
}
