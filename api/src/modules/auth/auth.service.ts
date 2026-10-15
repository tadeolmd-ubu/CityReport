import { createHash, randomInt } from "node:crypto";

import bcrypt from "bcryptjs";

import { prisma } from "../../prisma";
import { signToken } from "../../shared/jwt";
import type { LoginInput, LoginResponse } from "../../shared/types";
import { sendVerificationCode } from "../mail/mail.service";
import type {
  RegisterInput,
  ResendInput,
  VerifyEmailInput,
} from "./auth.validator";

/** Lo mínimo que usamos del logger; evita acoplar el service a Fastify/Pino. */
export interface Logger {
  warn(obj: Record<string, unknown>, msg: string): void;
}

/** Caducidad del código de verificación (debe coincidir con la plantilla del correo). */
export const CODE_TTL_MINUTES = 10;

const BCRYPT_ROUNDS = 10;

/** Intentos permitidos por código antes de exigir uno nuevo. */
const MAX_INTENTOS = 5;

/** El código se guarda hasheado; nunca en claro. */
function hashCodigo(codigo: string): string {
  return createHash("sha256").update(codigo).digest("hex");
}

/** Código numérico de 6 dígitos con ceros a la izquierda. */
function generarCodigo(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Datos de un código de verificación de correo (ya hasheado). */
function datosCodigo(codigo: string) {
  return {
    proposito: "EMAIL" as const,
    codigoHash: hashCodigo(codigo),
    expiracion: new Date(Date.now() + CODE_TTL_MINUTES * 60_000),
  };
}

/** Detecta la violación de unicidad de Prisma (P2002) sin acoplarse a su tipo. */
function esViolacionUnica(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === "P2002"
  );
}

export interface RegisteredUser {
  id: string;
  fullName: string;
  email: string;
  requiresVerification: true;
}

/**
 * Registra un usuario y le envía un código de verificación.
 * NO devuelve token: el login queda bloqueado hasta verificar el correo.
 * Un fallo de envío no rompe el registro (el usuario ya existe y podrá pedir reenvío).
 */
export async function register(
  input: RegisterInput,
  log: Logger,
): Promise<RegisteredUser> {
  const existente = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existente) {
    throw Object.assign(new Error("El correo ya está registrado"), {
      statusCode: 409,
    });
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const codigo = generarCodigo();

  const usuario = await prisma.user
    .create({
      data: {
        fullName: input.fullName,
        email: input.email,
        passwordHash,
        emailVerificado: false,
        // El código se crea anidado: una sola query atómica, sin transacción
        // interactiva (evita P2028 con el pooler de Supabase bajo concurrencia).
        codigosVerificacion: { create: datosCodigo(codigo) },
      },
    })
    .catch((error) => {
      // Carrera: dos registros con el mismo correo pasan el findUnique y uno
      // choca contra el índice único. Lo tratamos igual que el 409 de arriba.
      if (esViolacionUnica(error)) {
        throw Object.assign(new Error("El correo ya está registrado"), {
          statusCode: 409,
        });
      }
      throw error;
    });

  // Fuera de la transacción y sin bloquear: si el correo falla, el usuario ya
  // existe; se loguea y se responde igual (el código queda guardado para reenvío).
  try {
    await sendVerificationCode(usuario.email, codigo, CODE_TTL_MINUTES);
  } catch (error) {
    log.warn(
      { err: error, email: usuario.email },
      "No se pudo enviar el código de verificación",
    );
  }

  return {
    id: usuario.id,
    fullName: usuario.fullName,
    email: usuario.email,
    requiresVerification: true,
  };
}

/**
 * Genera y envía un código de verificación nuevo.
 * Respuesta genérica: no revela si el correo existe o si ya está verificado.
 * No hace falta invalidar el anterior: verifyEmail usa siempre el más reciente.
 */
export async function resendVerificationCode(
  input: ResendInput,
  log: Logger,
): Promise<{ sent: true }> {
  const usuario = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!usuario || usuario.emailVerificado) {
    return { sent: true };
  }

  const codigo = generarCodigo();

  await prisma.codigoVerificacion.create({
    data: { identificadorUsuario: usuario.id, ...datosCodigo(codigo) },
  });

  try {
    await sendVerificationCode(usuario.email, codigo, CODE_TTL_MINUTES);
  } catch (error) {
    log.warn(
      { err: error, email: usuario.email },
      "No se pudo enviar el código de verificación",
    );
  }

  return { sent: true };
}

/**
 * Valida el código de verificación y marca el correo como verificado.
 * El código es de un solo uso y caduca a los CODE_TTL_MINUTES.
 */
export async function verifyEmail(
  input: VerifyEmailInput,
): Promise<{ verified: true }> {
  const usuario = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (!usuario) {
    throw Object.assign(new Error("Código inválido o expirado"), {
      statusCode: 400,
    });
  }
  if (usuario.emailVerificado) {
    throw Object.assign(new Error("El correo ya está verificado"), {
      statusCode: 409,
    });
  }

  const codigo = await prisma.codigoVerificacion.findFirst({
    where: {
      identificadorUsuario: usuario.id,
      proposito: "EMAIL",
      verificado: false,
    },
    orderBy: { fechaCreacion: "desc" },
  });

  if (!codigo || codigo.expiracion < new Date()) {
    throw Object.assign(new Error("Código inválido o expirado"), {
      statusCode: 400,
    });
  }
  if (codigo.intentos >= MAX_INTENTOS) {
    throw Object.assign(
      new Error("Demasiados intentos, solicita un nuevo código"),
      { statusCode: 429 },
    );
  }

  if (codigo.codigoHash !== hashCodigo(input.code)) {
    await prisma.codigoVerificacion.update({
      where: { identificador: codigo.identificador },
      data: { intentos: { increment: 1 } },
    });
    throw Object.assign(new Error("Código inválido o expirado"), {
      statusCode: 400,
    });
  }

  await prisma.$transaction([
    prisma.codigoVerificacion.update({
      where: { identificador: codigo.identificador },
      data: { verificado: true, fechaUso: new Date() },
    }),
    prisma.user.update({
      where: { id: usuario.id },
      data: { emailVerificado: true },
    }),
  ]);

  return { verified: true };
}

/**
 * Login con email + contraseña. Requiere el correo verificado.
 * Devuelve un JWT y el usuario público (sin passwordHash).
 */
export async function login(input: LoginInput): Promise<LoginResponse> {
  const usuario = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (!usuario || !usuario.activo) {
    throw Object.assign(new Error("Credenciales inválidas"), {
      statusCode: 401,
    });
  }

  const passwordOk = await bcrypt.compare(input.password, usuario.passwordHash);
  if (!passwordOk) {
    throw Object.assign(new Error("Credenciales inválidas"), {
      statusCode: 401,
    });
  }

  if (!usuario.emailVerificado) {
    throw Object.assign(
      new Error("Debes verificar tu correo antes de iniciar sesión"),
      { statusCode: 403 },
    );
  }

  const token = signToken({ id: usuario.id, role: usuario.role });

  return {
    token,
    user: {
      id: usuario.id,
      fullName: usuario.fullName,
      email: usuario.email,
      role: usuario.role,
    },
  };
}
