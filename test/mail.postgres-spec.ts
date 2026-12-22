import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureHttp } from '../src/common/http/configure-http';
import { MailService } from '../src/mail/mail.service';

const inbox = process.env.TEST_MAILPIT_URL;
const smtpSuite = inbox ? describe : describe.skip;

smtpSuite('password recovery through Mailpit and PostgreSQL', () => {
  let app: NestExpressApplication;
  let api: URL;

  beforeAll(async () => {
    const database = new URL(process.env.DATABASE_URL ?? '');
    api = new URL(inbox!);
    if (
      database.hostname !== '127.0.0.1' ||
      !/^\/kowo_test_[a-f0-9]+$/.test(database.pathname) ||
      api.hostname !== '127.0.0.1' ||
      process.env.MAIL_HOST !== '127.0.0.1'
    )
      throw new Error('Isolated PostgreSQL and Mailpit are required');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    configureHttp(app);
    await app.init();
    await module.get(MailService).verify();
  }, 20_000);

  afterAll(async () => app?.close());

  async function readMessage(email: string, subject: string) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const response = await fetch(new URL('/api/v1/messages', api), {
        signal: AbortSignal.timeout(2_000),
      });
      if (!response.ok) throw new Error('Mailpit listing unavailable');
      const list = (await response.json()) as {
        messages: Array<{
          ID: string;
          Subject: string;
          To: Array<{ Address: string }>;
        }>;
      };
      const message = list.messages.find(
        (candidate) =>
          candidate.Subject === subject &&
          candidate.To.some((recipient) => recipient.Address === email),
      );
      if (message) {
        const detail = await fetch(
          new URL('/api/v1/message/' + encodeURIComponent(message.ID), api),
          {
            signal: AbortSignal.timeout(2_000),
          },
        );
        if (!detail.ok) throw new Error('Mailpit message unavailable');
        return (await detail.json()) as {
          HTML: string;
          Text: string;
          Subject: string;
        };
      }
      await delay(100);
    }
    throw new Error('Synthetic email was not delivered');
  }

  it('accepts recovery and delivers a bilingual-safe reset link using only server configuration', async () => {
    const email = randomUUID() + '@example.test';
    const initialPassword = 'synthetic-password';
    const http = () => request(app.getHttpServer());
    await http()
      .post('/auth/register')
      .send({
        firstName: 'Ana',
        lastName: 'Pérez',
        phone: '+50688888888',
        email,
        password: initialPassword,
      })
      .expect(201);
    await http()
      .post('/auth/password/forgot')
      .send({ email, locale: 'fr' })
      .expect(400);
    await http()
      .post('/auth/password/forgot')
      .set('Accept-Language', 'en')
      .set('Host', 'ignored.example.test')
      .send({ email, locale: 'en' })
      .expect(202, '');
    const message = await readMessage(
      email,
      'Reset your password | KOWÖ FOTOARTE',
    );
    expect(message.Subject).toBe('Reset your password | KOWÖ FOTOARTE');
    const link = message.Text.match(/https?:\/\/[^\s]+/)?.[0];
    const reset = new URL(link ?? '');
    const trusted = new URL(process.env.PASSWORD_RESET_URL ?? '');
    expect(reset.origin + reset.pathname).toBe(
      trusted.origin + trusted.pathname,
    );
    expect(message.HTML).toContain('lang="en"');
    const token = reset.searchParams.get('token');
    const password = 'new-synthetic-password';
    await http()
      .post('/auth/password/reset')
      .send({ token, password })
      .expect(204);
    await http()
      .post('/auth/password/reset')
      .send({ token, password })
      .expect(400);
    await http().post('/auth/login').send({ email, password }).expect(403);
    const verification = await readMessage(
      email,
      'Verifica tu correo electrónico | KOWÖ FOTOARTE',
    );
    const verifyUrl = new URL(
      verification.Text.match(/https?:\/\/[^\s]+/)?.[0] ?? '',
    );
    await http()
      .post('/auth/email/verify')
      .send({ token: verifyUrl.searchParams.get('token') })
      .expect(200);
    await http().post('/auth/login').send({ email, password }).expect(201);

    const englishEmail = randomUUID() + '@example.test';
    await http()
      .post('/auth/register')
      .set('Accept-Language', 'en')
      .set('Host', 'ignored.example.test')
      .send({
        firstName: 'Ana',
        lastName: 'Pérez',
        phone: '+50688888888',
        email: englishEmail,
        password,
        preferredLanguage: 'EN',
        preferredCurrency: 'USD',
      })
      .expect(201);
    const english = await readMessage(
      englishEmail,
      'Verify your email address | KOWÖ FOTOARTE',
    );
    const englishUrl = new URL(
      english.Text.match(/https?:\/\/[^\s]+/)?.[0] ?? '',
    );
    const configured = new URL(
      process.env.EMAIL_VERIFICATION_URL ??
        'http://localhost:4200/verify-email',
    );
    expect(englishUrl.origin + englishUrl.pathname).toBe(
      configured.origin + configured.pathname,
    );
    expect(english.HTML).toContain('lang="en"');
    await http()
      .post('/auth/email/verify')
      .send({ token: englishUrl.searchParams.get('token') })
      .expect(200);
  }, 20_000);
});
