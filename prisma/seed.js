import 'dotenv/config';
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { PrismaPg } from '@prisma/adapter-pg';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('@prisma/client');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const pontosRaw = JSON.parse(
  readFileSync(join(__dirname, '../pontosDeApoioAtualizados.json'), 'utf-8')
);

async function main() {
  // Cria a rota BR-319 (rota principal dos dados existentes)
  const br319 = await prisma.rota.upsert({
    where: { id: 'br319-manaus-porto-velho' },
    update: {},
    create: {
      id: 'br319-manaus-porto-velho',
      nome: 'BR-319',
      descricao: 'Rodovia federal que liga Manaus a Porto Velho',
      origem: 'Manaus, AM',
      destino: 'Porto Velho, RO',
      distanciaKm: 855,
      ativa: true,
    },
  });

  console.log(`Rota criada: ${br319.nome} (${br319.id})`);

  // Mapa de tipos do JSON para o enum do Prisma
  const tipoMap = {
    REFERENCIA: 'REFERENCIA',
    CIDADE: 'CIDADE',
    ALIMENTACAO: 'ALIMENTACAO',
    BALSA: 'BALSA',
    POUSO_SEGURO: 'POUSO_SEGURO',
    ABASTECIMENTO: 'ABASTECIMENTO',
  };

  let criados = 0;
  for (const ponto of pontosRaw) {
    const tipo = tipoMap[ponto.tipo];
    if (!tipo) {
      console.warn(`Tipo desconhecido "${ponto.tipo}" para ponto "${ponto.nome}" — ignorando.`);
      continue;
    }

    await prisma.pontoDeApoio.create({
      data: {
        nome: ponto.nome,
        latitude: ponto.latitude,
        longitude: ponto.longitude,
        tipo,
        descricao: ponto.descricao ?? null,
        urlMapa: ponto.mapa ?? null,
        ativo: true,
        rotaId: br319.id,
      },
    });
    criados++;
    console.log(`  ✓ ${ponto.nome}`);
  }

  console.log(`\nSeed concluído: ${criados} pontos de apoio inseridos na rota ${br319.nome}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
