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

  async function readMessage(email: string) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const response = await fetch(new URL('/api/v1/messages', api), {
        signal: AbortSignal.timeout(2_000),
      });
      if (!response.ok) throw new Error('Mailpit listing unavailable');
      const list = (await response.json()) as {
        messages: Array<{ ID: string; To: Array<{ Address: string }> }>;
      };
      const message = list.messages.find((candidate) =>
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
      .send({ email, password: initialPassword })
      .expect(201);
    await http()
      .post('/auth/password/forgot')
      .send({ email, locale: 'fr' })
      .expect(400);
    await http()
      .post('/auth/password/forgot')
      .set('Host', 'ignored.example.test')
      .send({ email, locale: 'en' })
      .expect(202, '');
    const message = await readMessage(email);
    expect(message.Subject).toBe('Reset your password');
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
    await http().post('/auth/login').send({ email, password }).expect(201);
  }, 20_000);
});
