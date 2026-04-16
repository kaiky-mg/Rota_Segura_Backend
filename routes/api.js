import express from 'express';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

import { createObstaculoRoutes } from './obstaculos.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const supportPointsFilePath = path.resolve(__dirname, '../pontosDeApoioAtualizados.json');

const dicasSeguranca = [
  { id: 1, dica: 'Verifique os pneus e estepe antes de iniciar o trecho de terra.' },
  { id: 2, dica: 'Leve agua potavel e alimentos nao pereciveis para pelo menos 2 dias.' },
  { id: 3, dica: 'Evite viajar durante a noite no trecho do meio.' },
  { id: 4, dica: 'Em epoca de chuva, informe-se sobre as condicoes das pontes.' },
  { id: 5, dica: 'Mantenha o tanque cheio. Postos sao escassos.' },
];

export function createApiRouter(dependencies) {
  const router = express.Router();

  router.get('/pontos-de-apoio', async (_req, res, next) => {
    try {
      const fileContent = await fs.readFile(supportPointsFilePath, 'utf-8');
      const points = JSON.parse(fileContent);
      return res.status(200).json(points);
    } catch (error) {
      return next(error);
    }
  });

  router.get('/dicas-seguranca', (_req, res) => {
    return res.status(200).json(dicasSeguranca);
  });

  router.use('/obstaculos', createObstaculoRoutes(dependencies));

  return router;
}
