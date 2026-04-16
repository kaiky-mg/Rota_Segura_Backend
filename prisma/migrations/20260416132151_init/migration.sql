/*
  Warnings:

  - The values [ALAGAMENTO,OBRA,ANIMAL_NA_PISTA,FISCALIZACAO,PISTA_INTERDITADA,PERIGO_GENERICO] on the enum `TipoObstaculo` will be removed. If these variants are still used in the database, this will fail.

*/
-- CreateEnum
CREATE TYPE "StatusDT" AS ENUM ('EM_ROTA', 'ENTREGUE', 'OCORRENCIA');

-- AlterEnum
BEGIN;
CREATE TYPE "TipoObstaculo_new" AS ENUM ('ACIDENTE', 'ATOLEIRO', 'BURACO', 'PONTE_QUEBRADA', 'VEICULO_PARADO', 'PROBLEMA_BALSA', 'INTERDICAO', 'OUTROS');
ALTER TABLE "obstaculos" ALTER COLUMN "tipo" TYPE "TipoObstaculo_new" USING ("tipo"::text::"TipoObstaculo_new");
ALTER TYPE "TipoObstaculo" RENAME TO "TipoObstaculo_old";
ALTER TYPE "TipoObstaculo_new" RENAME TO "TipoObstaculo";
DROP TYPE "public"."TipoObstaculo_old";
COMMIT;

-- AlterTable
ALTER TABLE "motoristas" ADD COLUMN     "matricula" TEXT;

-- AlterTable
ALTER TABLE "viagens" ADD COLUMN     "condicao_clima" TEXT,
ADD COLUMN     "temperatura" DOUBLE PRECISION,
ADD COLUMN     "umidade" DOUBLE PRECISION,
ADD COLUMN     "vento" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "documentos_transporte" (
    "id" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "status" "StatusDT" NOT NULL DEFAULT 'EM_ROTA',
    "viagemId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documentos_transporte_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "documentos_transporte" ADD CONSTRAINT "documentos_transporte_viagemId_fkey" FOREIGN KEY ("viagemId") REFERENCES "viagens"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
