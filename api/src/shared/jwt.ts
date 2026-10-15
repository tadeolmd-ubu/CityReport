import jwt from "jsonwebtoken";

import { env } from "../env";
import type { Role } from "./types";

/** Claims que viajan en el JWT. `sub` = id del usuario. */
export interface JwtPayload {
  sub: string;
  role: Role;
}

/** Validez del token de sesión. */
const EXPIRES_IN_SECONDS = 60 * 60 * 24 * 7; // 7 días

/** Firma el token de sesión. */
export function signToken(user: { id: string; role: Role }): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: EXPIRES_IN_SECONDS,
  });
}

/** Verifica y devuelve los claims. Lanza 401 si el token es inválido o expiró. */
export function verifyToken(token: string): JwtPayload {
  let decoded: string | jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw Object.assign(new Error("Token inválido o expirado"), {
      statusCode: 401,
    });
  }

  if (
    typeof decoded === "string" ||
    typeof decoded.sub !== "string" ||
    typeof decoded.role !== "string"
  ) {
    throw Object.assign(new Error("Token inválido"), { statusCode: 401 });
  }

  return { sub: decoded.sub, role: decoded.role as Role };
}
