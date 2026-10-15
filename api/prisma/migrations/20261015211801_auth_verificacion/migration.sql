-- CreateEnum
CREATE TYPE "PropositoCodigo" AS ENUM ('CORREO', 'RECUPERACION');

-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "email_verificado" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "codigos_verificacion" (
    "identificador" UUID NOT NULL,
    "identificador_usuario" UUID NOT NULL,
    "proposito" "PropositoCodigo" NOT NULL,
    "codigo_hash" VARCHAR(64) NOT NULL,
    "expiracion" TIMESTAMPTZ(6) NOT NULL,
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "verificado" BOOLEAN NOT NULL DEFAULT false,
    "fecha_creacion" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_uso" TIMESTAMPTZ(6),

    CONSTRAINT "codigos_verificacion_pkey" PRIMARY KEY ("identificador")
);

-- CreateIndex
CREATE INDEX "codigos_verificacion_identificador_usuario_proposito_idx" ON "codigos_verificacion"("identificador_usuario", "proposito");

-- AddForeignKey
ALTER TABLE "codigos_verificacion" ADD CONSTRAINT "codigos_verificacion_identificador_usuario_fkey" FOREIGN KEY ("identificador_usuario") REFERENCES "usuarios"("identificador") ON DELETE CASCADE ON UPDATE CASCADE;
