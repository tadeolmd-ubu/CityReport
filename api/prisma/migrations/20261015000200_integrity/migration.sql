-- Las restricciones CHECK y los índices de expresión no se representan en Prisma 6.
-- Mantenerlos en migraciones SQL; db push no los instala.
-- Autenticación propia: no se crean políticas para anon/authenticated.
-- Prisma debe conectarse con un rol de backend que pueda omitir RLS (no desde Expo).
ALTER TABLE "usuarios" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "reportes" ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX "usuarios_correo_normalizado_key" ON "usuarios" (lower(btrim("correo")));

ALTER TABLE "usuarios"
    ADD CONSTRAINT "usuarios_nombre_no_vacio" CHECK (length(btrim("nombre_completo")) > 0),
    ADD CONSTRAINT "usuarios_correo_no_vacio" CHECK (length(btrim("correo")) > 0),
    ADD CONSTRAINT "usuarios_hash_no_vacio" CHECK (length(btrim("contrasena_protegida")) > 0);

ALTER TABLE "reportes"
    ADD CONSTRAINT "reportes_descripcion_no_vacia" CHECK (length(btrim("descripcion")) > 0),
    ADD CONSTRAINT "reportes_foto_no_vacia" CHECK (length(btrim("direccion_foto")) > 0),
    ADD CONSTRAINT "reportes_coordenadas_validas" CHECK (
        ("latitud" IS NULL AND "longitud" IS NULL)
        OR ("latitud" IS NOT NULL AND "longitud" IS NOT NULL
            AND "latitud" BETWEEN -90 AND 90 AND "longitud" BETWEEN -180 AND 180)
    ),
    ADD CONSTRAINT "reportes_estado_coherente" CHECK (
        ("estado" = 'PENDIENTE'
            AND "identificador_asignado" IS NULL AND "fecha_asignacion" IS NULL
            AND "direccion_foto_evidencia" IS NULL AND "fecha_resolucion" IS NULL
            AND "notas_resolucion" IS NULL)
        OR ("estado" = 'ASIGNADO'
            AND "identificador_asignado" IS NOT NULL AND "fecha_asignacion" IS NOT NULL
            AND "direccion_foto_evidencia" IS NULL AND "fecha_resolucion" IS NULL
            AND "notas_resolucion" IS NULL)
        OR ("estado" = 'RESUELTO'
            AND "identificador_asignado" IS NOT NULL AND "fecha_asignacion" IS NOT NULL
            AND "direccion_foto_evidencia" IS NOT NULL
            AND length(btrim("direccion_foto_evidencia")) > 0
            AND "fecha_resolucion" IS NOT NULL)
    ),
    ADD CONSTRAINT "reportes_fechas_coherentes" CHECK (
        ("fecha_asignacion" IS NULL OR "fecha_asignacion" >= "fecha_creacion")
        AND ("fecha_resolucion" IS NULL OR "fecha_resolucion" >= "fecha_asignacion")
    );
