import type { MailLocale } from '../config/mail.config';
import { defaults } from '../email-templates/content';
import { renderSecurityEmail } from './security-email';
export function renderEmailVerification(
  base: string,
  token: string,
  locale: MailLocale,
  seconds: number,
  firstName?: string,
) {
  return renderSecurityEmail(defaults.EMAIL_VERIFICATION[locale], {
    code: 'EMAIL_VERIFICATION',
    base,
    token,
    locale,
    seconds,
    firstName,
  });
}
