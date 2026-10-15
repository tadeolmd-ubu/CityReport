CREATE SCHEMA IF NOT EXISTS "public";

CREATE TYPE "RolUsuario" AS ENUM ('CIUDADANO', 'TRABAJADOR', 'GOBIERNO');
CREATE TYPE "EstadoReporte" AS ENUM ('PENDIENTE', 'ASIGNADO', 'RESUELTO');

CREATE TABLE "usuarios" (
    "identificador" UUID NOT NULL,
    "nombre_completo" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "contrasena_protegida" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL DEFAULT 'CIUDADANO',
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("identificador")
);

CREATE TABLE "reportes" (
    "identificador" UUID NOT NULL,
    "descripcion" TEXT NOT NULL,
    "direccion_foto" TEXT NOT NULL,
    "latitud" DOUBLE PRECISION,
    "longitud" DOUBLE PRECISION,
    "estado" "EstadoReporte" NOT NULL DEFAULT 'PENDIENTE',
    "identificador_creador" UUID NOT NULL,
    "identificador_asignado" UUID,
    "fecha_asignacion" TIMESTAMP(3),
    "direccion_foto_evidencia" TEXT,
    "notas_resolucion" TEXT,
    "fecha_resolucion" TIMESTAMP(3),
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reportes_pkey" PRIMARY KEY ("identificador")
);

CREATE UNIQUE INDEX "usuarios_correo_key" ON "usuarios"("correo");
CREATE INDEX "reportes_estado_idx" ON "reportes"("estado");
CREATE INDEX "reportes_identificador_creador_idx" ON "reportes"("identificador_creador");
CREATE INDEX "reportes_identificador_asignado_idx" ON "reportes"("identificador_asignado");

ALTER TABLE "reportes" ADD CONSTRAINT "reportes_identificador_creador_fkey"
    FOREIGN KEY ("identificador_creador") REFERENCES "usuarios"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_identificador_asignado_fkey"
    FOREIGN KEY ("identificador_asignado") REFERENCES "usuarios"("identificador") ON DELETE RESTRICT ON UPDATE CASCADE;
