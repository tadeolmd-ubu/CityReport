BEGIN;

-- Ampliación aditiva: no elimina reportes ni modifica los roles del MVP.
ALTER TABLE "usuarios"
    ADD COLUMN "activo" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "identificador_area" UUID;

ALTER TABLE "reportes"
    ADD COLUMN "identificador_area" UUID,
    ADD COLUMN "identificador_categoria" UUID,
    ALTER COLUMN "descripcion" DROP NOT NULL,
    DROP CONSTRAINT "reportes_descripcion_no_vacia";

CREATE TABLE "areas" (
    "identificador" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "areas_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "areas_nombre_no_vacio" CHECK (length(btrim("nombre")) > 0)
);

CREATE TABLE "categorias" (
    "identificador" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activa" BOOLEAN NOT NULL DEFAULT true,
    "identificador_area" UUID NOT NULL,
    CONSTRAINT "categorias_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "categorias_nombre_no_vacio" CHECK (length(btrim("nombre")) > 0)
);

CREATE TABLE "estados" (
    "identificador" SMALLSERIAL NOT NULL,
    "codigo" "EstadoReporte" NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    CONSTRAINT "estados_pkey" PRIMARY KEY ("identificador")
);

-- Cargar el catálogo ANTES de crear la FK de los reportes existentes.
INSERT INTO "estados" ("codigo", "nombre", "descripcion") VALUES
    ('PENDIENTE', 'Pendiente', 'Recibido, pendiente de asignación.'),
    ('ASIGNADO', 'Asignado', 'Asignado a un trabajador para su atención.'),
    ('RESUELTO', 'Resuelto', 'Reparación finalizada con evidencia fotográfica.');

CREATE TABLE "fotos_reporte" (
    "identificador" UUID NOT NULL,
    "identificador_reporte" UUID NOT NULL,
    "direccion_archivo" TEXT NOT NULL,
    "tipo_contenido" TEXT,
    "tamano_bytes" BIGINT,
    "es_evidencia" BOOLEAN NOT NULL DEFAULT false,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fotos_reporte_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "fotos_reporte_direccion_no_vacia" CHECK (length(btrim("direccion_archivo")) > 0),
    CONSTRAINT "fotos_reporte_tamano_positivo" CHECK ("tamano_bytes" IS NULL OR "tamano_bytes" > 0)
);

CREATE TABLE "historial_estados" (
    "identificador" UUID NOT NULL,
    "identificador_reporte" UUID NOT NULL,
    "estado_anterior" "EstadoReporte",
    "estado_nuevo" "EstadoReporte" NOT NULL,
    "identificador_autor" UUID,
    "comentario" TEXT,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "historial_estados_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "historial_estados_cambio_distinto" CHECK (
        "estado_anterior" IS NULL OR "estado_anterior" <> "estado_nuevo"
    )
);

CREATE TABLE "sesiones" (
    "identificador" UUID NOT NULL,
    "identificador_usuario" UUID NOT NULL,
    "resumen_token" VARCHAR(64) NOT NULL,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_vencimiento" TIMESTAMPTZ(6) NOT NULL,
    "fecha_revocacion" TIMESTAMPTZ(6),
    CONSTRAINT "sesiones_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "sesiones_vencimiento_valido" CHECK ("fecha_vencimiento" > "fecha_creacion"),
    CONSTRAINT "sesiones_resumen_valido" CHECK ("resumen_token" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT "sesiones_revocacion_valida" CHECK ("fecha_revocacion" IS NULL OR "fecha_revocacion" >= "fecha_creacion")
);

CREATE TABLE "tokens_recuperacion" (
    "identificador" UUID NOT NULL,
    "identificador_usuario" UUID NOT NULL,
    "resumen_token" VARCHAR(64) NOT NULL,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_vencimiento" TIMESTAMPTZ(6) NOT NULL,
    "fecha_uso" TIMESTAMPTZ(6),
    CONSTRAINT "tokens_recuperacion_pkey" PRIMARY KEY ("identificador"),
    CONSTRAINT "tokens_recuperacion_vencimiento_valido" CHECK ("fecha_vencimiento" > "fecha_creacion"),
    CONSTRAINT "tokens_recuperacion_resumen_valido" CHECK ("resumen_token" ~ '^[0-9a-f]{64}$'),
    CONSTRAINT "tokens_recuperacion_uso_valido" CHECK (
        "fecha_uso" IS NULL OR ("fecha_uso" >= "fecha_creacion" AND "fecha_uso" < "fecha_vencimiento")
    )
);

CREATE UNIQUE INDEX "areas_nombre_key" ON "areas"("nombre");
CREATE UNIQUE INDEX "categorias_nombre_key" ON "categorias"("nombre");
CREATE INDEX "categorias_identificador_area_idx" ON "categorias"("identificador_area");
CREATE UNIQUE INDEX "estados_codigo_key" ON "estados"("codigo");
CREATE UNIQUE INDEX "fotos_reporte_archivo_por_reporte_key"
    ON "fotos_reporte"("identificador_reporte", "direccion_archivo", "es_evidencia");
CREATE INDEX "fotos_reporte_identificador_reporte_idx" ON "fotos_reporte"("identificador_reporte");
CREATE INDEX "historial_estados_identificador_reporte_fecha_creacion_idx" ON "historial_estados"("identificador_reporte", "fecha_creacion");
CREATE INDEX "historial_estados_identificador_autor_idx" ON "historial_estados"("identificador_autor");
CREATE UNIQUE INDEX "sesiones_resumen_token_key" ON "sesiones"("resumen_token");
CREATE INDEX "sesiones_identificador_usuario_idx" ON "sesiones"("identificador_usuario");
CREATE INDEX "sesiones_fecha_vencimiento_idx" ON "sesiones"("fecha_vencimiento");
CREATE UNIQUE INDEX "tokens_recuperacion_resumen_token_key" ON "tokens_recuperacion"("resumen_token");
CREATE INDEX "tokens_recuperacion_identificador_usuario_idx" ON "tokens_recuperacion"("identificador_usuario");
CREATE INDEX "tokens_recuperacion_fecha_vencimiento_idx" ON "tokens_recuperacion"("fecha_vencimiento");
CREATE INDEX "usuarios_identificador_area_idx" ON "usuarios"("identificador_area");
CREATE INDEX "reportes_identificador_categoria_idx" ON "reportes"("identificador_categoria");
CREATE INDEX "reportes_identificador_area_estado_fecha_creacion_idx" ON "reportes"("identificador_area", "estado", "fecha_creacion");

ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_identificador_area_fkey"
    FOREIGN KEY ("identificador_area") REFERENCES "areas"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_identificador_categoria_fkey"
    FOREIGN KEY ("identificador_categoria") REFERENCES "categorias"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_identificador_area_fkey"
    FOREIGN KEY ("identificador_area") REFERENCES "areas"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_estado_fkey"
    FOREIGN KEY ("estado") REFERENCES "estados"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "categorias" ADD CONSTRAINT "categorias_identificador_area_fkey"
    FOREIGN KEY ("identificador_area") REFERENCES "areas"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "fotos_reporte" ADD CONSTRAINT "fotos_reporte_identificador_reporte_fkey"
    FOREIGN KEY ("identificador_reporte") REFERENCES "reportes"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "historial_estados" ADD CONSTRAINT "historial_estados_identificador_reporte_fkey"
    FOREIGN KEY ("identificador_reporte") REFERENCES "reportes"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "historial_estados" ADD CONSTRAINT "historial_estados_identificador_autor_fkey"
    FOREIGN KEY ("identificador_autor") REFERENCES "usuarios"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "historial_estados" ADD CONSTRAINT "historial_estados_estado_anterior_fkey"
    FOREIGN KEY ("estado_anterior") REFERENCES "estados"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "historial_estados" ADD CONSTRAINT "historial_estados_estado_nuevo_fkey"
    FOREIGN KEY ("estado_nuevo") REFERENCES "estados"("codigo") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_identificador_usuario_fkey"
    FOREIGN KEY ("identificador_usuario") REFERENCES "usuarios"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tokens_recuperacion" ADD CONSTRAINT "tokens_recuperacion_identificador_usuario_fkey"
    FOREIGN KEY ("identificador_usuario") REFERENCES "usuarios"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Recuperar fotos ya existentes sin borrar los campos usados por el cliente actual.
INSERT INTO "fotos_reporte" ("identificador", "identificador_reporte", "direccion_archivo", "fecha_creacion")
SELECT gen_random_uuid(), "identificador", "direccion_foto", "fecha_creacion" AT TIME ZONE 'UTC'
FROM "reportes";

INSERT INTO "fotos_reporte" ("identificador", "identificador_reporte", "direccion_archivo", "es_evidencia", "fecha_creacion")
SELECT gen_random_uuid(), "identificador", "direccion_foto_evidencia", true, "fecha_resolucion" AT TIME ZONE 'UTC'
FROM "reportes" WHERE "direccion_foto_evidencia" IS NOT NULL;

-- No inventar cambios pasados ni atribuirlos a alguien: registrar solo una instantánea.
INSERT INTO "historial_estados" (
    "identificador", "identificador_reporte", "estado_nuevo", "comentario"
)
SELECT gen_random_uuid(), "identificador", "estado",
    'Estado existente al ampliar el modelo; no se dispone del historial anterior.'
FROM "reportes";

-- Mismo aislamiento que las tablas originales: acceso exclusivamente mediante la API.
ALTER TABLE "areas" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "categorias" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "estados" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "fotos_reporte" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "historial_estados" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sesiones" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "tokens_recuperacion" ENABLE ROW LEVEL SECURITY;

COMMIT;
