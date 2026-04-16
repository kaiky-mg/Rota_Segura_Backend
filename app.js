import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { requestIdMiddleware } from './middlewares/requestIdMiddleware.js';
import { createHttpLoggerMiddleware } from './middlewares/httpLoggerMiddleware.js';
import { notFoundMiddleware } from './middlewares/notFoundMiddleware.js';
import { errorHandlerMiddleware } from './middlewares/errorHandlerMiddleware.js';
import { createApiRouter } from './routes/api.js';

export function createApp(dependencies) {
  const app = express();

  app.disable('x-powered-by');

  // Pipeline de request padronizado para rastreabilidade e segurança.
  app.use(helmet());
  app.use(cors());
  app.use(express.json());
  app.use(cookieParser());
  app.use(requestIdMiddleware);
  app.use(createHttpLoggerMiddleware(dependencies.logger));

  app.use('/api', createApiRouter(dependencies));

  app.use(notFoundMiddleware);
  app.use(errorHandlerMiddleware);

  return app;
}