export function errorHandlerMiddleware(err, req, res, next) {
  const statusCode =
    Number.isInteger(err.statusCode) && err.statusCode > 0
      ? err.statusCode
      : Number.isInteger(err.status) && err.status > 0
        ? err.status
        : 500;

  if (req.log) {
    req.log.error(
      {
        err,
        requestId: req.id,
      },
      'Erro nao tratado na requisicao',
    );
  }

  if (res.headersSent) {
    return next(err);
  }

  const payload = {
    error: statusCode >= 500 ? 'Erro interno no servidor.' : err.message,
    requestId: req.id,
  };

  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) {
    payload.details = err.message;
  }

  return res.status(statusCode).json(payload);
}
