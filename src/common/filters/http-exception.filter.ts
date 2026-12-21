import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

const errors: Record<number, [string, string]> = {
  400: ['INVALID_REQUEST', 'Invalid request'],
  401: ['UNAUTHORIZED', 'Authentication failed'],
  403: ['FORBIDDEN', 'Access denied'],
  404: ['NOT_FOUND', 'Resource not found'],
  409: ['CONFLICT', 'Request conflicts with existing data'],
  413: ['BODY_TOO_LARGE', 'Request body is too large'],
  429: ['RATE_LIMITED', 'Too many requests'],
  500: ['INTERNAL_ERROR', 'Internal server error'],
  503: ['UNAVAILABLE', 'Service unavailable'],
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(error: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    let status = 500;
    let diagnostic = 'UnhandledError';
    if (error instanceof HttpException) {
      status = error.getStatus();
      diagnostic = 'HttpException';
    } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      status = { P2002: 409, P2025: 404, P2003: 400 }[error.code] ?? 500;
      diagnostic = /^P[0-9]{4}$/.test(error.code) ? error.code : 'PrismaError';
    }
    if (error instanceof Error && 'type' in error) {
      if (error.type === 'entity.too.large') status = 413;
      if (error.type === 'entity.parse.failed') status = 400;
    }
    const detail = error instanceof HttpException ? error.getResponse() : null;
    const verificationRequired =
      status === 403 &&
      detail &&
      typeof detail === 'object' &&
      'code' in detail &&
      detail.code === 'EMAIL_NOT_VERIFIED';
    const [code, message] = verificationRequired
      ? ['EMAIL_NOT_VERIFIED', 'Email verification required']
      : (errors[status] ?? ['HTTP_ERROR', 'Request failed']);
    const requestId = response.getHeader('X-Request-Id');
    if (status >= 500) {
      this.logger.error(
        diagnostic + ' requestId=' + String(requestId ?? 'unavailable'),
      );
    }
    response
      .status(status)
      .json({ statusCode: status, code, message, requestId });
  }
}
