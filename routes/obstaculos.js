import express from 'express';
import { ObstaculoController } from '../controller/ObstaculoController.js'; // Ajuste o caminho se necessário

// Exportamos uma função em vez de só o router. 
// Assim conseguimos receber o 'io' e o 'prisma' lá do server.js!
export default function obstaculoRoutes(io, prisma) {
  const router = express.Router();

  // 1. GET: Lista todos os obstáculos ativos
  router.get('/', (req, res) => ObstaculoController.listar(req, res, prisma));

  // 2. POST: Cria um novo obstáculo
  router.post('/', (req, res) => ObstaculoController.criar(req, res, io, prisma));

  // 3. PATCH: Confirma/Remove um obstáculo da pista
  router.patch('/:id/confirmar', (req, res) => ObstaculoController.confirmar(req, res, io, prisma));

  return router;
}