import { createHash, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureHttp } from '../src/common/http/configure-http';
import { AppConfig } from '../src/config/app.config';
import { MailService } from '../src/mail/mail.service';
import { MAIL_TRANSPORT, type MailMessage } from '../src/mail/mail.transport';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Verification with isolated PostgreSQL and simulated SMTP', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const send = jest
    .fn<Promise<void>, [MailMessage]>()
    .mockResolvedValue(undefined);
  const http = () => request(app.getHttpServer());
  const details = {
    firstName: 'Ana',
    lastName: 'Pérez',
    phone: '+50688888888',
    password: 'fixture-password',
  };
  const tokenFrom = (message: MailMessage) =>
    new URL(
      message.text.match(/https?:\/\/[^\s]+/)?.[0] ?? '',
    ).searchParams.get('token') ?? '';

  beforeAll(async () => {
    const database = new URL(process.env.DATABASE_URL ?? '');
    if (
      database.hostname !== '127.0.0.1' ||
      !/^\/kowo_test_[a-f0-9]+$/.test(database.pathname)
    ) {
      throw new Error('An isolated KOWO test database is required');
    }
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue({ ...new AppConfig(), mail: { defaultLocale: 'es' } })
      .overrideProvider(MAIL_TRANSPORT)
      .useValue(null)
      .overrideProvider(MailService)
      .useValue({ send })
      .compile();
    prisma = module.get(PrismaService);
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    configureHttp(app);
    await app.init();
  }, 20_000);

  afterAll(async () => app?.close());

  it('persists the account on SMTP failure and serializes concurrent resends', async () => {
    const email = randomUUID() + '@example.test';
    send.mockRejectedValueOnce(new Error('Synthetic SMTP failure'));
    const created = await http()
      .post('/auth/register')
      .send({ ...details, email })
      .expect(201);
    const userId = (created.body as { id: number }).id;
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true, verificationTokens: true },
    });
    expect(user).toMatchObject({
      role: 'CLIENT',
      emailVerifiedAt: null,
      profile: {
        phone: details.phone,
        preferredCurrency: 'CRC',
        preferredLanguage: 'ES',
      },
    });
    const previous = tokenFrom(send.mock.calls[0][0]);
    expect(user.verificationTokens[0].tokenHash).toBe(
      createHash('sha256').update(previous).digest('hex'),
    );
    expect(created.text).not.toContain(previous);
    await http()
      .post('/auth/register')
      .send({ ...details, email })
      .expect(409);
    await prisma.emailVerificationToken.updateMany({
      where: { userId },
      data: { createdAt: new Date(Date.now() - 61_000) },
    });

    const expected = { message: 'EMAIL_VERIFICATION_REQUEST_PROCESSED' };
    await Promise.all(
      [email, email, 'missing@example.test'].map((target) =>
        http()
          .post('/auth/email/resend')
          .send({ email: target })
          .expect(202)
          .expect(expected),
      ),
    );
    for (
      let attempt = 0;
      attempt < 100 && send.mock.calls.length < 2;
      attempt++
    )
      await delay(20);
    expect(send).toHaveBeenCalledTimes(2);
    const replacement = tokenFrom(send.mock.calls[1][0]);
    const stored = await prisma.emailVerificationToken.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
    });
    expect(stored).toHaveLength(2);
    expect(stored[0].revokedAt).not.toBeNull();
    expect(stored[1].revokedAt).toBeNull();
    await http()
      .post('/auth/email/verify')
      .send({ token: previous })
      .expect(400);
    await http()
      .post('/auth/email/verify')
      .send({ token: replacement })
      .expect(200);

    await http()
      .post('/auth/register')
      .set('Accept-Language', 'en')
      .send({
        ...details,
        email: randomUUID() + '@example.test',
        preferredLanguage: 'EN',
        preferredCurrency: 'USD',
      })
      .expect(201);
    expect(send.mock.calls[2][0].subject).toBe(
      'Verify your email address | KOWÖ FOTOARTE',
    );
  });
});
