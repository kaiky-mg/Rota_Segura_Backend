import pinoHttp from 'pino-http';

export function createHttpLoggerMiddleware(logger) {
  return pinoHttp({
    logger,
    genReqId: (req) => req.id,
    customLogLevel: (_req, res, err) => {
      if (err || res.statusCode >= 500) {
        return 'error';
      }

      if (res.statusCode >= 400) {
        return 'warn';
      }

      return 'info';
    },
    customProps: (req) => ({ requestId: req.id }),
  });
}
