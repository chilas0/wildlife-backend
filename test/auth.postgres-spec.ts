import { randomUUID } from 'node:crypto';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import { setTimeout as delay } from 'node:timers/promises';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PASSWORD_RESET_DELIVERY } from '../src/auth/password-recovery.service';
import { configureHttp } from '../src/common/http/configure-http';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Authentication with isolated PostgreSQL', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  const delivery = jest
    .fn<Promise<void>, [string, string]>()
    .mockResolvedValue(undefined);
  const password = 'fixture-password';
  const profile = {
    firstName: 'Ana',
    lastName: 'Pérez',
    phone: '+50688888888',
  };
  const register = async (email: string) => {
    const registered = await base()
      .post('/auth/register')
      .send({ ...profile, email, password })
      .expect(201);
    await prisma.user.update({
      where: { email },
      data: { emailVerifiedAt: new Date() },
    });
    return registered;
  };
  const base = () => request(app.getHttpServer());
  const bearer = (token: string) => 'Bearer ' + token;

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      url.hostname !== '127.0.0.1' ||
      !/^\/kowo_test_[a-f0-9]+$/.test(url.pathname)
    ) {
      throw new Error('An isolated KOWO test database is required');
    }
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PASSWORD_RESET_DELIVERY)
      .useValue({ send: delivery })
      .compile();
    prisma = module.get(PrismaService);
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    configureHttp(app);
    await app.init();
  }, 20_000);

  afterAll(async () => {
    await app?.close();
  });

  it('registers, rotates once across simultaneous requests, reloads roles and revokes access', async () => {
    const email = randomUUID() + '@example.test';
    const registered = await register(email);
    const login = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const payload = {
      refreshToken: String(
        (login.body as { refreshToken: string }).refreshToken,
      ),
    };
    const responses = await Promise.all([
      base().post('/auth/refresh').send(payload),
      base().post('/auth/refresh').send(payload),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      200, 401,
    ]);
    const rotated = responses.find((response) => response.status === 200)!;
    const token = String((rotated.body as { accessToken: string }).accessToken);
    await prisma.user.update({ where: { email }, data: { role: Role.ADMIN } });
    await base()
      .get('/auth/me')
      .set('Authorization', bearer(token))
      .expect(200)
      .expect({
        id: (registered.body as { id: number }).id,
        email,
        role: Role.ADMIN,
      });
    await base()
      .post('/auth/logout')
      .set('Authorization', bearer(token))
      .expect(204);
    await base()
      .get('/auth/me')
      .set('Authorization', bearer(token))
      .expect(401);
    await base()
      .post('/auth/refresh')
      .send({
        refreshToken: (rotated.body as { refreshToken: string }).refreshToken,
      })
      .expect(401);
  });

  it('rejects expired sessions and sessions of inactive accounts', async () => {
    const email = randomUUID() + '@example.test';
    const registered = await register(email);
    const login = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    await prisma.authSession.updateMany({
      where: { userId: Number((registered.body as { id: number }).id) },
      data: { expiresAt: new Date(0) },
    });
    await base()
      .post('/auth/refresh')
      .send({
        refreshToken: (login.body as { refreshToken: string }).refreshToken,
      })
      .expect(401);
    const second = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    await prisma.user.update({ where: { email }, data: { isActive: false } });
    await base()
      .post('/auth/refresh')
      .send({
        refreshToken: (second.body as { refreshToken: string }).refreshToken,
      })
      .expect(401);
    await base()
      .get('/auth/me')
      .set(
        'Authorization',
        bearer(String((second.body as { accessToken: string }).accessToken)),
      )
      .expect(401);
  });

  it('does not revive a session when refresh races with global logout', async () => {
    const email = randomUUID() + '@example.test';
    await register(email);
    const first = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const second = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const [logout, refresh] = await Promise.all([
      base()
        .post('/auth/logout-all')
        .set(
          'Authorization',
          bearer(String((first.body as { accessToken: string }).accessToken)),
        ),
      base()
        .post('/auth/refresh')
        .send({
          refreshToken: (second.body as { refreshToken: string }).refreshToken,
        }),
    ]);
    expect(logout.status).toBe(204);
    expect([200, 401]).toContain(refresh.status);
    const token =
      refresh.status === 200
        ? (refresh.body as { accessToken: string }).accessToken
        : (second.body as { accessToken: string }).accessToken;
    await base()
      .get('/auth/me')
      .set('Authorization', bearer(String(token)))
      .expect(401);
  });

  it('consumes recovery once and revokes existing sessions when changing the password', async () => {
    const email = randomUUID() + '@example.test';
    await register(email);
    const login = await base()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    await base()
      .post('/auth/password/forgot')
      .send({ email: 'missing@example.test' })
      .expect(202);
    expect(delivery).not.toHaveBeenCalled();
    await base().post('/auth/password/forgot').send({ email }).expect(202);
    for (
      let attempt = 0;
      attempt < 100 && !delivery.mock.calls.length;
      attempt += 1
    ) {
      await delay(25);
    }
    expect(delivery).toHaveBeenCalledTimes(1);
    const [, token] = delivery.mock.calls[0];
    const newPassword = 'new-fixture-password';
    await base()
      .post('/auth/password/reset')
      .send({
        token: '0'.repeat(64),
        password: newPassword,
      })
      .expect(400);
    await prisma.passwordReset.updateMany({
      where: { user: { email } },
      data: { expiresAt: new Date(0) },
    });
    await base()
      .post('/auth/password/reset')
      .send({ token, password: newPassword })
      .expect(400);
    await prisma.passwordReset.updateMany({
      where: { user: { email } },
      data: { expiresAt: new Date(Date.now() + 60_000) },
    });
    const responses = await Promise.all([
      base()
        .post('/auth/password/reset')
        .send({ token, password: newPassword }),
      base()
        .post('/auth/password/reset')
        .send({ token, password: newPassword }),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      204, 400,
    ]);
    await base()
      .get('/auth/me')
      .set(
        'Authorization',
        bearer(String((login.body as { accessToken: string }).accessToken)),
      )
      .expect(401);
    await base().post('/auth/login').send({ email, password }).expect(401);
    await base()
      .post('/auth/login')
      .send({ email, password: newPassword })
      .expect(201);
  });
});
