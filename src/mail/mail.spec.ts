import { readMailConfig } from '../config/mail.config';
import { MailService } from './mail.service';
import { createSmtpTransport } from './mail.transport';
import { renderPasswordReset } from './password-reset.template';
import { createServer } from 'node:net';
import { AddressInfo } from 'node:net';

const local = {
  MAIL_ENABLED: 'true',
  MAIL_HOST: '127.0.0.1',
  MAIL_PORT: '1025',
  MAIL_FROM_ADDRESS: 'no-reply@kowo.test',
  PASSWORD_RESET_URL: 'http://localhost:4200/reset-password',
};

describe('transactional email', () => {
  it('is opt-in and allows local SMTP and the default locale explicitly', () => {
    expect(readMailConfig({}, 'test')).toBeUndefined();
    expect(readMailConfig(local, 'test', 60)).toMatchObject({
      host: '127.0.0.1',
      defaultLocale: 'es',
      secure: false,
    });
  });

  it.each([
    ['MAIL_HOST', 'smtp.example.com'],
    ['MAIL_FROM_NAME', 'Name\r\nBcc: test@example.test'],
    ['MAIL_DEFAULT_LOCALE', 'fr'],
    ['PASSWORD_RESET_URL', 'https://example.test/reset?redirect=unexpected'],
  ])('rejects invalid %s without disclosing the value', (key, value) => {
    expect(() =>
      readMailConfig({ ...local, [key]: value }, 'test', 60),
    ).toThrow(new Error('Invalid configuration for ' + key));
  });

  it('requires authenticated TLS and HTTPS in production', () => {
    expect(() => readMailConfig(local, 'production', 60)).toThrow(
      'MAIL_HOST_OR_PORT',
    );
    const production = {
      ...local,
      MAIL_HOST: 'smtp.example.com',
      MAIL_PORT: '587',
      MAIL_USER: 'fixture',
      MAIL_PASSWORD: 'synthetic',
      PASSWORD_RESET_URL: 'https://shop.example.com/reset',
    };
    expect(() => readMailConfig(production, 'production', 60)).toThrow(
      'MAIL_TLS',
    );
    expect(
      readMailConfig(
        { ...production, MAIL_REQUIRE_TLS: 'true' },
        'production',
        60,
      ),
    ).toMatchObject({ requireTls: true });
  });

  it.each([
    ['es', 'Restablece tu contraseña | KOWÖ FOTOARTE'],
    ['en', 'Reset your password | KOWÖ FOTOARTE'],
  ] as const)(
    'renders HTML and plaintext in %s with an encoded token',
    (locale, subject) => {
      const result = renderPasswordReset(
        'https://shop.example.com/reset',
        '"><test>&',
        locale,
        900,
      );
      expect(result.subject).toBe(subject);
      expect(result.html).toContain(`lang="${locale}"`);
      expect(result.html).not.toContain('<test>');
      expect(result.text).toContain('token=%22%3E%3Ctest%3E%26');
    },
  );

  it('rejects header injection before sending', async () => {
    const send = jest.fn();
    const mail = new MailService({ send, verify: jest.fn() });
    await expect(
      mail.send({
        to: 'person@example.test',
        subject: 'subject\r\nBcc: other@example.test',
        html: '',
        text: '',
      }),
    ).rejects.toThrow('Mail transport unavailable');
    expect(send).not.toHaveBeenCalled();
  });

  it('redacts an SMTP rejection during verification and delivery', async () => {
    const server = createServer((socket) =>
      socket.end('554 synthetic-sensitive-details\r\n'),
    );
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    try {
      const config = readMailConfig(
        {
          ...local,
          MAIL_PORT: String((server.address() as AddressInfo).port),
        },
        'test',
        60,
      )!;
      const smtp = createSmtpTransport(config);
      await expect(smtp.verify()).rejects.toThrow(
        /^Mail transport unavailable$/,
      );
      await expect(
        smtp.send({
          to: 'person@example.test',
          subject: 'sample',
          html: '<p>sample</p>',
          text: 'sample',
        }),
      ).rejects.toThrow(/^Mail transport unavailable$/);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
