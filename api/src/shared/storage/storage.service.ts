import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "../../env";

/** Tamaño máximo aceptado por foto (8 MB). */
export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

/** Carpeta del fallback local (cuando no hay Supabase Storage configurado). */
export const LOCAL_UPLOADS_DIR = join(process.cwd(), "var", "uploads");

/** MIME → extensión: con esto nombramos el archivo guardado. */
const EXT_POR_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/heic": ".heic",
  "image/heif": ".heif",
};

/** Extensión → MIME: con esto servimos el archivo del fallback local. */
const MIME_POR_EXT: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
  ".heif": "image/heif",
};

export interface StoredPhoto {
  /** URL absoluta (Supabase) o relativa `/files/...` si se guardó en disco. */
  url: string;
  contentType: string;
  size: number;
}

let supabase: SupabaseClient | null = null;

/** Cliente de Supabase solo si hay credenciales; si no, se usa disco local. */
function getSupabase(): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  supabase ??= createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return supabase;
}

/** Extensión para el nombre del archivo, a partir del MIME recibido. */
export function extensionParaMime(mimetype: string): string {
  return EXT_POR_MIME[mimetype.toLowerCase()] ?? ".jpg";
}

/** MIME para servir un archivo local a partir de su nombre. */
export function mimeDeArchivo(nombre: string): string {
  const punto = nombre.lastIndexOf(".");
  const ext = punto >= 0 ? nombre.slice(punto).toLowerCase() : "";
  return MIME_POR_EXT[ext] ?? "application/octet-stream";
}

/**
 * Guarda una foto. Prefiere Supabase Storage (ARQUITECTURA §10, con la service
 * role key en la API) y cae a disco local si no hay credenciales, de modo que el
 * flujo funciona igual en la demo sin configurar nada extra.
 */
export async function subirFoto(
  buffer: Buffer,
  mimetype: string,
): Promise<StoredPhoto> {
  const contentType = mimetype.toLowerCase();
  const nombre = `${randomUUID()}${extensionParaMime(contentType)}`;
  const cliente = getSupabase();

  if (cliente) {
    const ruta = `reportes/${nombre}`;
    const { error } = await cliente.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .upload(ruta, buffer, { contentType, upsert: false });

    if (error) {
      throw Object.assign(
        new Error(`No se pudo subir la foto: ${error.message}`),
        { statusCode: 502 },
      );
    }

    const { data } = cliente.storage
      .from(env.SUPABASE_STORAGE_BUCKET)
      .getPublicUrl(ruta);
    return { url: data.publicUrl, contentType, size: buffer.length };
  }

  await mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  await writeFile(join(LOCAL_UPLOADS_DIR, nombre), buffer);
  return { url: `/files/${nombre}`, contentType, size: buffer.length };
}
