import { Injectable } from '@nestjs/common';
import { MailConfig, readMailConfig } from './mail.config';

function positiveInteger(
  name: string,
  maximum: number,
  fallback?: number,
): number {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    throw new Error('Invalid configuration for ' + name);
  }
  return value;
}

@Injectable()
export class AppConfig {
  readonly environment = process.env.NODE_ENV ?? 'development';
  readonly jwtSecret: string;
  readonly jwtIssuer = process.env.JWT_ISSUER?.trim() || undefined;
  readonly jwtAudience = process.env.JWT_AUDIENCE?.trim() || undefined;
  readonly accessTokenSeconds = positiveInteger('JWT_EXPIRES_IN', 2147483647);
  readonly refreshTokenSeconds = positiveInteger(
    'REFRESH_TOKEN_TTL_SECONDS',
    2147483647,
  );
  readonly passwordResetSeconds =
    process.env.PASSWORD_RESET_TTL_SECONDS === undefined
      ? undefined
      : positiveInteger('PASSWORD_RESET_TTL_SECONDS', 2147483647);
  readonly port = positiveInteger('PORT', 65535, 3000);
  readonly corsOrigins: string[];
  readonly mail?: MailConfig;
  readonly emailVerificationSeconds = positiveInteger(
    'EMAIL_VERIFICATION_TTL_SECONDS',
    2147483647,
    86400,
  );
  readonly emailVerificationUrl: string;

  constructor() {
    if (!['development', 'test', 'production'].includes(this.environment)) {
      throw new Error('Invalid configuration for NODE_ENV');
    }
    try {
      const configured =
        process.env.EMAIL_VERIFICATION_URL ??
        (this.environment === 'production'
          ? ''
          : 'http://localhost:4200/verify-email');
      const url = new URL(configured);
      if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.hash ||
        (this.environment === 'production' && url.protocol !== 'https:')
      ) {
        throw new Error();
      }
      this.emailVerificationUrl = url.href;
    } catch {
      throw new Error('Invalid configuration for EMAIL_VERIFICATION_URL');
    }
    this.mail = readMailConfig(
      process.env,
      this.environment,
      this.passwordResetSeconds,
    );
    if (Boolean(this.jwtIssuer) !== Boolean(this.jwtAudience)) {
      throw new Error('Invalid configuration for JWT_ISSUER_AND_AUDIENCE');
    }
    const secret = process.env.JWT_SECRET;
    if (!secret || Buffer.byteLength(secret.trim(), 'utf8') < 32) {
      throw new Error('Invalid configuration for JWT_SECRET');
    }
    this.jwtSecret = secret;
    try {
      const url = new URL(process.env.DATABASE_URL ?? '');
      if (
        !['postgresql:', 'postgres:'].includes(url.protocol) ||
        !url.hostname ||
        url.pathname.length < 2
      ) {
        throw new Error();
      }
    } catch {
      throw new Error('Invalid configuration for DATABASE_URL');
    }
    try {
      this.corsOrigins = (process.env.CORS_ORIGINS ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
      for (const origin of this.corsOrigins) {
        const url = new URL(origin);
        if (
          !['https:', 'http:'].includes(url.protocol) ||
          url.origin !== origin ||
          (this.environment === 'production' && url.protocol !== 'https:')
        ) {
          throw new Error();
        }
      }
    } catch {
      throw new Error('Invalid configuration for CORS_ORIGINS');
    }
  }
}
