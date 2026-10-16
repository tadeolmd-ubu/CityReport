import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";

import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import { authenticate } from "../../shared/middleware/authenticate";
import {
  LOCAL_UPLOADS_DIR,
  MAX_PHOTO_BYTES,
  mimeDeArchivo,
  subirFoto,
} from "../../shared/storage/storage.service";

/** Solo servimos archivos con el patrón que generamos (UUID + extensión conocida). */
const fileParamsSchema = z.object({
  nombre: z
    .string()
    .regex(/^[0-9a-f-]{36}\.(?:jpe?g|png|webp|gif|heic|heif)$/i, "Archivo inválido"),
});

/**
 * Fotos (ARQUITECTURA §10):
 * - POST /uploads        (autenticado) recibe multipart con el campo `file` y
 *   devuelve { url }, guardando en Supabase Storage o en disco local.
 * - GET  /files/:nombre  sirve las fotos del fallback local.
 */
export async function uploadRoutes(app: FastifyInstance) {
  app.post(
    "/uploads",
    { preHandler: [authenticate] },
    async (request, reply) => {
      const archivo = await request.file({
        limits: { fileSize: MAX_PHOTO_BYTES },
      });

      if (!archivo) {
        throw Object.assign(new Error("Adjunta una imagen para subir"), {
          statusCode: 400,
        });
      }

      // El fetch de Expo puede no enviar content-type: lo deducimos del nombre.
      const contentType = archivo.mimetype.startsWith("image/")
        ? archivo.mimetype
        : mimeDeArchivo(archivo.filename ?? "");
      if (!contentType.startsWith("image/")) {
        throw Object.assign(new Error("El archivo debe ser una imagen"), {
          statusCode: 400,
        });
      }

      let buffer: Buffer;
      try {
        buffer = await archivo.toBuffer();
      } catch {
        throw Object.assign(
          new Error("La imagen supera el tamaño máximo de 8 MB"),
          { statusCode: 413 },
        );
      }

      const foto = await subirFoto(buffer, contentType);
      return reply.status(201).send({
        ...foto,
        url: urlAbsoluta(foto.url, request),
      });
    },
  );

  app.get("/files/:nombre", async (request, reply) => {
    const { nombre } = fileParamsSchema.parse(request.params);
    const ruta = join(LOCAL_UPLOADS_DIR, nombre);

    try {
      await stat(ruta);
    } catch {
      throw Object.assign(new Error("Archivo no encontrado"), { statusCode: 404 });
    }

    return reply.type(mimeDeArchivo(nombre)).send(createReadStream(ruta));
  });
}

/**
 * El fallback local devuelve una ruta relativa (`/files/...`): la convertimos en
 * URL absoluta usando el host de la petición, así funciona tanto en web
 * (localhost) como en un teléfono (IP LAN) sin configurar nada.
 */
function urlAbsoluta(url: string, request: FastifyRequest): string {
  if (!url.startsWith("/")) return url;
  const host = request.headers.host ?? `localhost:${request.socket.localPort}`;
  return `${request.protocol}://${host}${url}`;
}
