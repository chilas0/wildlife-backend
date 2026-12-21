import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import helmet from 'helmet';
import { AppConfig } from '../../config/app.config';
import { HttpExceptionFilter } from '../filters/http-exception.filter';
import { createRateLimiter } from './rate-limit';

export function configureHttp(app: NestExpressApplication): void {
  const config = app.get(AppConfig);
  app.set('trust proxy', false);
  app.use(
    helmet({
      strictTransportSecurity:
        config.environment === 'production' ? undefined : false,
    }),
  );
  app.use(((request, response, next) => {
    if (/^\/(?:auth|users)(?:\/|$)/i.test(request.path)) {
      response.setHeader('Cache-Control', 'no-store');
    }
    response.setHeader('X-Request-Id', randomUUID());
    next();
  }) satisfies RequestHandler);
  app.enableCors({ origin: config.corsOrigins, credentials: false });
  app.use(createRateLimiter());
  app.useBodyParser('json', { limit: '32kb', inflate: false });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: { target: false, value: false },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
}
