-- CreateEnum
CREATE TYPE "StatusMotorista" AS ENUM ('ATIVO', 'INATIVO');

-- CreateEnum
CREATE TYPE "TipoPontoDeApoio" AS ENUM ('REFERENCIA', 'CIDADE', 'ALIMENTACAO', 'BALSA', 'POUSO_SEGURO', 'ABASTECIMENTO');

-- CreateEnum
CREATE TYPE "TipoObstaculo" AS ENUM ('ACIDENTE', 'BURACO', 'ALAGAMENTO', 'OBRA', 'ANIMAL_NA_PISTA', 'FISCALIZACAO', 'PISTA_INTERDITADA', 'PERIGO_GENERICO');

-- CreateEnum
CREATE TYPE "SentidoViagem" AS ENUM ('IDA', 'VOLTA');

-- CreateEnum
CREATE TYPE "StatusViagem" AS ENUM ('EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA');

-- CreateTable
CREATE TABLE "motoristas" (
    "id" TEXT NOT NULL,
    "azureId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fotoUrl" TEXT,
    "cnh" TEXT,
    "status" "StatusMotorista" NOT NULL DEFAULT 'ATIVO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "motoristas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rotas" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "origem" TEXT NOT NULL,
    "destino" TEXT NOT NULL,
    "distanciaKm" DOUBLE PRECISION,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pontos_de_apoio" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "tipo" "TipoPontoDeApoio" NOT NULL,
    "descricao" TEXT,
    "urlMapa" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "rotaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pontos_de_apoio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "obstaculos" (
    "id" TEXT NOT NULL,
    "tipo" "TipoObstaculo" NOT NULL,
    "descricao" TEXT,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "motoristaId" TEXT NOT NULL,
    "rotaId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "obstaculos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "viagens" (
    "id" TEXT NOT NULL,
    "motoristaId" TEXT NOT NULL,
    "rotaId" TEXT NOT NULL,
    "sentido" "SentidoViagem" NOT NULL,
    "status" "StatusViagem" NOT NULL DEFAULT 'EM_ANDAMENTO',
    "iniciadaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalizadaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "viagens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "confirmacoes_obstaculos" (
    "id" TEXT NOT NULL,
    "obstaculoId" TEXT NOT NULL,
    "motoristaId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "confirmacoes_obstaculos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "motoristas_azureId_key" ON "motoristas"("azureId");

-- CreateIndex
CREATE UNIQUE INDEX "motoristas_email_key" ON "motoristas"("email");

-- CreateIndex
CREATE UNIQUE INDEX "confirmacoes_obstaculos_obstaculoId_motoristaId_key" ON "confirmacoes_obstaculos"("obstaculoId", "motoristaId");

-- AddForeignKey
ALTER TABLE "pontos_de_apoio" ADD CONSTRAINT "pontos_de_apoio_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "rotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "obstaculos" ADD CONSTRAINT "obstaculos_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "motoristas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "obstaculos" ADD CONSTRAINT "obstaculos_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "rotas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "motoristas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "viagens" ADD CONSTRAINT "viagens_rotaId_fkey" FOREIGN KEY ("rotaId") REFERENCES "rotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacoes_obstaculos" ADD CONSTRAINT "confirmacoes_obstaculos_obstaculoId_fkey" FOREIGN KEY ("obstaculoId") REFERENCES "obstaculos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "confirmacoes_obstaculos" ADD CONSTRAINT "confirmacoes_obstaculos_motoristaId_fkey" FOREIGN KEY ("motoristaId") REFERENCES "motoristas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
