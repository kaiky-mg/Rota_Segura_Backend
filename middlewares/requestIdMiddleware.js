import { randomUUID } from 'crypto';

export function requestIdMiddleware(req, res, next) {
  const headerRequestId = req.headers['x-request-id'];
  const requestId =
    typeof headerRequestId === 'string' && headerRequestId.trim().length > 0
      ? headerRequestId
      : randomUUID();

  req.id = requestId;
  res.setHeader('x-request-id', requestId);

  next();
}
