import express from 'express';
import { createObstaculoController } from '../controller/ObstaculoController.js';

export function createObstaculoRoutes(dependencies) {
  const router = express.Router();
  const controller = createObstaculoController(dependencies);

  router.get('/', controller.listar);
  router.post('/', controller.criar);
  router.patch('/:id/confirmar', controller.confirmar);

  return router;
}