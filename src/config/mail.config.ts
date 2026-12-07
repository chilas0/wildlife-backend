import { isEmail, isFQDN } from 'class-validator';

export const MAIL_LOCALES = ['es', 'en'] as const;
export type MailLocale = (typeof MAIL_LOCALES)[number];

export interface MailConfig {
  host: string;
  port: number;
  secure: boolean;
  requireTls: boolean;
  auth?: { user: string; pass: string };
  fromName: string;
  fromAddress: string;
  defaultLocale: MailLocale;
  connectionTimeout: number;
  socketTimeout: number;
  passwordResetUrl: string;
}

function invalid(name: string): never {
  throw new Error('Invalid configuration for ' + name);
}

function flag(env: NodeJS.ProcessEnv, name: string, fallback = false): boolean {
  const value = env[name];
  if (value === undefined) return fallback;
  if (value === 'true' || value === 'false') return value === 'true';
  return invalid(name);
}

function integer(
  env: NodeJS.ProcessEnv,
  name: string,
  maximum: number,
  fallback?: number,
): number {
  const value = Number(env[name] ?? fallback);
  if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
    return invalid(name);
  }
  return value;
}

export function readMailConfig(
  env: NodeJS.ProcessEnv,
  environment: string,
  passwordResetSeconds?: number,
): MailConfig | undefined {
  if (!flag(env, 'MAIL_ENABLED')) return undefined;
  if (!passwordResetSeconds) invalid('PASSWORD_RESET_TTL_SECONDS');
  const production = environment === 'production';
  const host = env.MAIL_HOST?.trim().toLowerCase() ?? '';
  const port = integer(env, 'MAIL_PORT', 65535);
  const secure = flag(env, 'MAIL_SECURE');
  const requireTls = flag(env, 'MAIL_REQUIRE_TLS');
  const loopback = ['127.0.0.1', 'localhost', '::1'];
  if (production) {
    if (
      !isFQDN(host) ||
      /(?:^|\.)(?:localhost|local|test|invalid|internal)$/.test(host) ||
      host.includes('mailpit') ||
      port === 1025
    )
      invalid('MAIL_HOST_OR_PORT');
    if (!secure && !requireTls) invalid('MAIL_TLS');
  } else if (!loopback.includes(host)) {
    invalid('MAIL_HOST');
  }
  const user = env.MAIL_USER;
  const pass = env.MAIL_PASSWORD;
  if (
    Boolean(user?.trim()) !== Boolean(pass?.trim()) ||
    (production && (!user?.trim() || !pass?.trim()))
  )
    invalid('MAIL_AUTH');
  const fromAddress = env.MAIL_FROM_ADDRESS?.trim() ?? '';
  const fromName = env.MAIL_FROM_NAME ?? 'KOWÖ FOTOARTE';
  if (!isEmail(fromAddress) || /[\r\n]/.test(fromAddress))
    invalid('MAIL_FROM_ADDRESS');
  if (!fromName.trim() || fromName.length > 100 || /[\r\n]/.test(fromName)) {
    invalid('MAIL_FROM_NAME');
  }
  const defaultLocale = env.MAIL_DEFAULT_LOCALE ?? 'es';
  if (defaultLocale !== 'es' && defaultLocale !== 'en')
    invalid('MAIL_DEFAULT_LOCALE');
  let resetUrl: URL;
  try {
    resetUrl = new URL(env.PASSWORD_RESET_URL ?? '');
  } catch {
    return invalid('PASSWORD_RESET_URL');
  }
  if (
    resetUrl.username ||
    resetUrl.password ||
    resetUrl.hash ||
    resetUrl.search ||
    (resetUrl.protocol !== 'https:' &&
      (production ||
        resetUrl.protocol !== 'http:' ||
        ![...loopback, '[::1]'].includes(resetUrl.hostname)))
  )
    invalid('PASSWORD_RESET_URL');

  return {
    host,
    port,
    secure,
    requireTls,
    fromName,
    fromAddress,
    defaultLocale,
    auth: user?.trim() && pass?.trim() ? { user, pass } : undefined,
    connectionTimeout: integer(env, 'MAIL_CONNECTION_TIMEOUT', 30_000, 5_000),
    socketTimeout: integer(env, 'MAIL_SOCKET_TIMEOUT', 60_000, 10_000),
    passwordResetUrl: resetUrl.href,
  };
}
