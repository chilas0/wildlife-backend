import type { RequestHandler } from 'express';

const authenticationLimits = new Map([
  ['/auth/login', 10],
  ['/auth/register', 5],
  ['/auth/email/verify', 10],
  ['/auth/email/resend', 5],
  ['/users/me/password', 5],
  ['/auth/refresh', 30],
  ['/auth/password/forgot', 5],
  ['/auth/password/reset', 5],
]);

export function createRateLimiter(
  windowMs = 60_000,
  maxClients = 10_000,
): RequestHandler {
  const buckets = new Map<string, { requests: number; resetAt: number }>();
  let sweepAt = 0;
  return (request, response, next) => {
    const now = Date.now();
    if (now >= sweepAt) {
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) {
          buckets.delete(key);
        }
      }
      sweepAt = now + windowMs;
    }

    const route = request.path.toLowerCase().replace(/\/+$/, '');
    const authLimit = ['POST', 'PATCH'].includes(request.method)
      ? authenticationLimits.get(route)
      : undefined;
    const limit = authLimit ?? 120;
    const key =
      (request.ip ?? request.socket.remoteAddress ?? 'unknown') +
      '|' +
      (authLimit ? route : 'general');
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (!bucket && buckets.size >= maxClients) {
        response.setHeader('Retry-After', Math.ceil(windowMs / 1000));
        response.status(429).json({
          statusCode: 429,
          code: 'RATE_LIMITED',
          message: 'Too many requests',
          requestId: response.getHeader('X-Request-Id'),
        });
        return;
      }
      bucket = { requests: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }
    bucket.requests += 1;
    if (bucket.requests > limit) {
      response.setHeader(
        'Retry-After',
        Math.ceil((bucket.resetAt - now) / 1000),
      );
      response.status(429).json({
        statusCode: 429,
        code: 'RATE_LIMITED',
        message: 'Too many requests',
        requestId: response.getHeader('X-Request-Id'),
      });
      return;
    }
    next();
  };
}
