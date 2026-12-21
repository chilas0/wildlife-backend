import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MailLocale } from '../config/mail.config';
import Handlebars from 'handlebars';
import { layout } from './password-reset.template';

const templates = {
  es: Handlebars.compile(
    readFileSync(
      join(__dirname, 'templates/es/email-verification.hbs'),
      'utf8',
    ),
  ),
  en: Handlebars.compile(
    readFileSync(
      join(__dirname, 'templates/en/email-verification.hbs'),
      'utf8',
    ),
  ),
};

export function renderEmailVerification(
  base: string,
  token: string,
  locale: MailLocale,
  seconds: number,
  firstName?: string,
) {
  const url = new URL(base);
  url.searchParams.set('token', token);
  const es = locale === 'es';
  const duration = new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: 'second',
    unitDisplay: 'long',
  }).format(seconds);
  const fields = {
    greeting: firstName
      ? (es ? 'Hola, ' : 'Hello, ') + firstName
      : es
        ? 'Hola'
        : 'Hello',
    title: es ? 'Bienvenido a KOWÖ Fotoarte' : 'Welcome to KOWÖ Fotoarte',
    action: es ? 'Confirma tu correo electrónico' : 'Verify your email address',
    link: url.href,
    expiry: es
      ? 'El enlace caduca en ' + duration + '.'
      : 'The link expires in ' + duration + '.',
    safety: es
      ? 'Si no solicitaste este correo, puedes ignorarlo.'
      : 'If you did not request this email, you can ignore it.',
  };
  return {
    subject: fields.action + ' | KOWÖ',
    text: Object.values(fields).join('\n\n'),
    html: layout(locale, templates[locale](fields)),
  };
}
