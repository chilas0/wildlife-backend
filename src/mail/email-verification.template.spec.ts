import { renderEmailVerification } from './email-verification.template';

describe('Email verification templates', () => {
  it.each([
    ['es', 'Verifica tu correo electrónico | KOWÖ FOTOARTE', '24 horas'],
    ['en', 'Verify your email address | KOWÖ FOTOARTE', '24 hours'],
  ] as const)(
    'renders %s using the server URL, TTL and escaped HTML',
    (locale, subject, ttl) => {
      const name = '<img src=x onerror=alert(1)>';
      const token = 'a'.repeat(64);
      const message = renderEmailVerification(
        'https://store.example.test/verify-email',
        token,
        locale,
        86400,
        name,
      );
      expect(message.subject).toBe(subject);
      expect(message.html).toContain('lang="' + locale + '"');
      expect(message.html).toContain('&lt;img');
      expect(message.html).not.toContain(name);
      expect(message.text).toContain(ttl);
      expect(message.text).toContain(
        'https://store.example.test/verify-email?lang=' +
          locale +
          '&token=' +
          token,
      );
    },
  );
});
