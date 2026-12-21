import { MailLocale } from '../config/mail.config';

const copy = {
  es: {
    title: 'Restablece tu contraseña',
    intro:
      'Recibimos una solicitud para restablecer tu contraseña de KOWÖ Fotoarte.',
    action: 'Restablecer contraseña',
    safety:
      'El enlace caduca y se puede usar una sola vez. Si no solicitaste el cambio, ignora este mensaje.',
  },
  en: {
    title: 'Reset your password',
    intro: 'We received a request to reset your KOWÖ Fotoarte password.',
    action: 'Reset password',
    safety:
      'The link expires and can only be used once. If you did not request this change, ignore this message.',
  },
} satisfies Record<MailLocale, Record<string, string>>;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function layout(locale: MailLocale, content: string): string {
  return `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#F5F3EB;color:#171B19;font-family:Montserrat,Arial,sans-serif">
<main style="box-sizing:border-box;max-width:600px;margin:24px auto;padding:clamp(20px,6vw,40px);background:#FFFFFF;border:1px solid #D8D1C1">
<p style="margin:0;color:#283B30;font-size:14px;font-weight:bold;letter-spacing:2px">KOWÖ FOTOARTE</p>
<div style="width:48px;height:3px;background:#A5A04D;margin-top:12px"></div>
${content}</main></body></html>`;
}

export function renderPasswordReset(
  base: string,
  token: string,
  locale: MailLocale,
) {
  const url = new URL(base);
  url.searchParams.set('token', token);
  const { title, intro, action, safety } = copy[locale];
  return {
    subject: title,
    text: [
      'KOWÖ FOTOARTE',
      title,
      intro,
      `${action}: ${url.href}`,
      safety,
    ].join('\n\n'),
    html: layout(
      locale,
      `<h1 style="font-family:'Cormorant Garamond',Georgia,serif;color:#283B30;font-size:32px">${title}</h1>
<p style="line-height:1.6">${intro}</p>
<p style="margin:28px 0"><a href="${escapeHtml(url.href)}" style="display:inline-block;padding:12px 18px;background:#283B30;color:#FFFFFF;text-decoration:underline">${action}</a></p>
<p style="line-height:1.6">${safety}</p>`,
    ),
  };
}
