import type { MailLocale } from '../config/mail.config';
import { defaults } from '../email-templates/content';
import { renderSecurityEmail } from './security-email';
export function renderPasswordReset(
  base: string,
  token: string,
  locale: MailLocale,
  seconds: number,
) {
  return renderSecurityEmail(defaults.PASSWORD_RESET[locale], {
    code: 'PASSWORD_RESET',
    base,
    token,
    locale,
    seconds,
  });
}
