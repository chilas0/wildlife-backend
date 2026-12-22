import { Injectable } from '@nestjs/common';
import Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { MailLocale } from '../config/mail.config';
import type { Content, TemplateCode } from '../email-templates/content';
import { EmailTemplateService } from '../email-templates/email-template.service';
import { MailService } from './mail.service';

const layout = Handlebars.compile(
  readFileSync(join(__dirname, 'templates/security.hbs'), 'utf8'),
  { strict: true },
);
const brand = 'KOWÖ FOTOARTE';

export function formatDuration(seconds: number, locale: MailLocale) {
  if (!Number.isSafeInteger(seconds) || seconds < 1)
    throw new Error('Invalid token lifetime');
  const parts: string[] = [];
  for (const [unit, size] of [
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ] as const) {
    const amount = Math.floor(seconds / size);
    seconds %= size;
    if (amount)
      parts.push(
        new Intl.NumberFormat(locale, {
          style: 'unit',
          unit,
          unitDisplay: 'long',
          useGrouping: false,
        }).format(amount),
      );
  }
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(parts);
}
interface SecurityEmail {
  code: TemplateCode;
  locale: MailLocale;
  base: string;
  token: string;
  seconds: number;
  firstName?: string;
}
export function renderSecurityEmail(
  copy: Content,
  { base, token, seconds, locale, firstName }: SecurityEmail,
) {
  const url = new URL(base);
  url.searchParams.set('lang', locale);
  url.searchParams.set('token', token);
  const link = url.href;
  const name = firstName?.trim();
  const greeting = name
    ? copy.greeting.replace('{{firstName}}', () => name)
    : copy.genericGreeting;
  const expirationText = copy.expirationText.replace(
    '{{expiration}}',
    formatDuration(seconds, locale),
  );
  const branded = (text: string) => text.replaceAll('{{brandName}}', brand);
  const subject = branded(copy.subject),
    title = branded(copy.title),
    body = branded(copy.body);
  const tagline =
    locale === 'es'
      ? 'La naturaleza tiene su arte.'
      : 'Nature has its own art.';
  const year = new Date().getUTCFullYear();
  const { buttonText, fallbackLinkText, securityNotice } = copy;
  return {
    subject,
    text: [
      brand,
      title,
      greeting,
      body,
      buttonText,
      expirationText,
      fallbackLinkText,
      link,
      securityNotice,
      tagline,
      '© ' + year + ' ' + brand,
    ].join('\n\n'),
    html: layout({
      subject,
      title,
      greeting,
      preheader: branded(copy.preheader),
      paragraphs: body.split('\n\n'),
      buttonText,
      expirationText,
      fallbackLinkText,
      link,
      securityNotice,
      tagline,
      year,
      locale,
    }),
  };
}
@Injectable()
export class SecurityMailer {
  constructor(
    private readonly templates: EmailTemplateService,
    private readonly mail: MailService,
  ) {}
  async send(to: string, input: SecurityEmail) {
    const content = await this.templates.resolve(input.code, input.locale);
    await this.mail.send({ to, ...renderSecurityEmail(content, input) });
  }
}
