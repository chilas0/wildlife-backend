import type { MailLocale } from '../config/mail.config';
export const codes = ['EMAIL_VERIFICATION', 'PASSWORD_RESET'] as const;
export type TemplateCode = (typeof codes)[number];
export const limits = {
  subject: 160,
  preheader: 200,
  title: 120,
  greeting: 100,
  genericGreeting: 80,
  body: 1200,
  buttonText: 80,
  expirationText: 240,
  fallbackLinkText: 240,
  securityNotice: 400,
};
export type Content = Record<keyof typeof limits, string>;

const es = {
  greeting: 'Hola, {{firstName}}:',
  genericGreeting: 'Hola:',
  fallbackLinkText:
    'Si el botón no funciona, copia y pega el siguiente enlace en tu navegador.',
};
const en = {
  greeting: 'Hello, {{firstName}}:',
  genericGreeting: 'Hello:',
  fallbackLinkText:
    'If the button does not work, copy and paste the following link into your browser.',
};
export const defaults: Record<TemplateCode, Record<MailLocale, Content>> = {
  EMAIL_VERIFICATION: {
    es: {
      ...es,
      subject: 'Verifica tu correo electrónico | KOWÖ FOTOARTE',
      preheader:
        'Confirma tu dirección de correo electrónico para activar tu cuenta.',
      title: 'Bienvenido a KOWÖ',
      body: 'Gracias por formar parte de KOWÖ, un espacio donde la fotografía y la naturaleza se encuentran.\n\nPara activar tu cuenta, solo necesitas confirmar tu dirección de correo electrónico.',
      buttonText: 'Verificar mi correo',
      expirationText: 'Este enlace es válido durante {{expiration}}.',
      securityNotice:
        'Si no has creado una cuenta en KOWÖ, puedes ignorar este correo.',
    },
    en: {
      ...en,
      subject: 'Verify your email address | KOWÖ FOTOARTE',
      preheader: 'Confirm your email address to activate your account.',
      title: 'Welcome to KOWÖ',
      body: 'Thank you for joining KOWÖ, a place where photography and nature come together.\n\nTo activate your account, simply confirm your email address.',
      buttonText: 'Verify my email',
      expirationText: 'This link is valid for {{expiration}}.',
      securityNotice:
        'If you did not create an account with KOWÖ, you can ignore this email.',
    },
  },
  PASSWORD_RESET: {
    es: {
      ...es,
      subject: 'Restablece tu contraseña | KOWÖ FOTOARTE',
      preheader:
        'Utiliza este enlace seguro para establecer una nueva contraseña.',
      title: 'Restablece tu contraseña',
      body: 'Recibimos una solicitud para restablecer la contraseña de tu cuenta en KOWÖ.\n\nPara establecer una nueva contraseña, utiliza el siguiente botón.',
      buttonText: 'Restablecer mi contraseña',
      expirationText:
        'Este enlace es válido durante {{expiration}} y solo puede utilizarse una vez.',
      securityNotice:
        'Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña permanecerá sin cambios.',
    },
    en: {
      ...en,
      subject: 'Reset your password | KOWÖ FOTOARTE',
      preheader: 'Use this secure link to set a new password.',
      title: 'Reset your password',
      body: 'We received a request to reset the password for your KOWÖ account.\n\nTo set a new password, use the button below.',
      buttonText: 'Reset my password',
      expirationText:
        'This link is valid for {{expiration}} and can only be used once.',
      securityNotice:
        'If you did not request this change, you can ignore this email. Your password will remain unchanged.',
    },
  },
};

export function resolveLocale(value: unknown): MailLocale {
  return typeof value === 'string' && value.trim().toLowerCase() === 'en'
    ? 'en'
    : 'es';
}

export function validContent(
  code: TemplateCode,
  locale: MailLocale,
  input: Content,
): boolean {
  const baseline = defaults[code][locale];
  // Keep required safety wording under code review until editorial policies exist.
  if (
    input.expirationText !== baseline.expirationText ||
    input.securityNotice !== baseline.securityNotice
  )
    return false;
  for (const key of Object.keys(limits) as (keyof Content)[]) {
    const value = input[key];
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      value.length > limits[key]
    )
      return false;
    const flat = key === 'body' ? value.replaceAll('\n\n', ' ') : value;
    if (
      /[<>@\p{Cc}\p{Cf}\p{Zl}\p{Zp}]|(?:https?|javascript|mailto|data):|\/\/|[\p{L}\d]\.[\p{L}\d]/iu.test(
        flat,
      )
    )
      return false;
    const safe =
      key === 'greeting'
        ? flat.replace('{{firstName}}', '')
        : key === 'expirationText'
          ? flat.replace('{{expiration}}', '')
          : ['title', 'body', 'preheader', 'subject'].includes(key)
            ? flat.replaceAll('{{brandName}}', '')
            : flat;
    if (/[{}]/.test(safe)) return false;
  }
  return input.greeting.includes('{{firstName}}');
}
