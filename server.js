import 'dotenv/config';

import { createServer } from 'http';
import { Server } from 'socket.io';

import { createApp } from './app.js';
import { logger } from './config/logger.js';
import { prisma, closeDatabaseConnections } from './config/prisma.js';
import { setupSocketServer } from './socket/setupSocket.js';

const parsedPort = Number.parseInt(process.env.PORT || '8080', 10);
const PORT = Number.isNaN(parsedPort) ? 8080 : parsedPort;

let io;
let shuttingDown = false;

const app = createApp({
  prisma,
  logger,
  getIO: () => io,
});

const httpServer = createServer(app);

io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH'],
  },
});

const socketLifecycle = setupSocketServer(io, {
  prisma,
  logger,
  weatherApiKey: process.env.WEATHER_API_KEY,
});

async function shutdown(signal) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  logger.info({ signal }, 'Encerrando servidor');

  socketLifecycle.stop();
  io.close();

  const forceExitTimer = setTimeout(() => {
    logger.error('Timeout ao encerrar aplicacao. Forcando saida.');
    process.exit(1);
  }, 10000);

  forceExitTimer.unref();

  httpServer.close(async () => {
    try {
      await closeDatabaseConnections();
      logger.info('Conexoes de banco encerradas com sucesso');
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Erro ao encerrar conexoes de banco');
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => {
  shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  shutdown('SIGTERM');
});

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  shutdown('uncaughtException');
});

httpServer.listen(PORT, '0.0.0.0', () => {
  logger.info({ port: PORT }, 'Servidor Rota Segura rodando');
});