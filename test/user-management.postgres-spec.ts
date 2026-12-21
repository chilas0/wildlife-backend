import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureHttp } from '../src/common/http/configure-http';
import { PrismaService } from '../src/prisma/prisma.service';

const profile = { firstName: 'Ana', lastName: 'Pérez', phone: '+50688888888' };
type AuthTokens = { accessToken: string; refreshToken: string };
type AddressSummary = { id: number; isDefault: boolean };
const password = 'fixture-password';
const hash = (value: string) =>
  createHash('sha256').update(value).digest('hex');

describe('User management in PostgreSQL', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let jwt: JwtService;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const database = new URL(process.env.DATABASE_URL ?? '');
    if (
      database.hostname !== '127.0.0.1' ||
      !/^\/kowo_test_[a-f0-9]+$/.test(database.pathname)
    ) {
      throw new Error('An isolated KOWO test database is required');
    }
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    prisma = module.get(PrismaService);
    jwt = module.get(JwtService);
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    configureHttp(app);
    await app.init();
  }, 20_000);

  afterAll(async () => app?.close());

  it('blocks pre-verification sessions, consumes a token once and completes a legacy profile', async () => {
    const email = randomUUID() + '@example.test';
    const user = await prisma.user.create({
      data: { email, password: await bcrypt.hash(password, 4), role: 'ADMIN' },
    });
    const refreshToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60_000);
    const session = await prisma.authSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hash(refreshToken),
        expiresAt,
      },
    });
    const oldJwt = jwt.sign({ sub: user.id, sid: session.id });
    const token = randomBytes(32).toString('hex');
    const revoked = randomBytes(32).toString('hex');
    const expired = randomBytes(32).toString('hex');
    await prisma.emailVerificationToken.createMany({
      data: [
        { userId: user.id, tokenHash: hash(token), expiresAt },
        {
          userId: user.id,
          tokenHash: hash(revoked),
          expiresAt,
          revokedAt: new Date(),
        },
        { userId: user.id, tokenHash: hash(expired), expiresAt: new Date(0) },
      ],
    });
    await http()
      .get('/auth/me')
      .set('Authorization', 'Bearer ' + oldJwt)
      .expect(401);
    await http().post('/auth/refresh').send({ refreshToken }).expect(401);
    await http().post('/auth/login').send({ email, password }).expect(403);
    await http()
      .post('/auth/email/verify')
      .send({ token: revoked })
      .expect(400);
    await http()
      .post('/auth/email/verify')
      .send({ token: expired })
      .expect(400);
    const requests = await Promise.all(
      [1, 2].map(() => http().post('/auth/email/verify').send({ token })),
    );
    expect(requests.map((result) => result.status).sort()).toEqual([200, 400]);
    await http()
      .get('/auth/me')
      .set('Authorization', 'Bearer ' + oldJwt)
      .expect(401);
    await http().post('/auth/refresh').send({ refreshToken }).expect(401);

    const login = await http()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const auth = 'Bearer ' + (login.body as AuthTokens).accessToken;
    await http()
      .get('/auth/me')
      .set('Authorization', auth)
      .expect({ id: user.id, email, role: 'ADMIN' });
    await http()
      .get('/users/me')
      .set('Authorization', auth)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          profileCompleted: false,
          firstName: null,
        }),
      );
    await http()
      .patch('/users/me')
      .set('Authorization', auth)
      .send({ firstName: 'Ana' })
      .expect(400);
    for (const field of [
      'email',
      'role',
      'isActive',
      'emailVerifiedAt',
      'userId',
      'password',
    ]) {
      await http()
        .patch('/users/me')
        .set('Authorization', auth)
        .send({ [field]: email })
        .expect(400);
    }
    await http()
      .patch('/users/me')
      .set('Authorization', auth)
      .send(profile)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          ...profile,
          profileCompleted: true,
          preferredCurrency: 'CRC',
        }),
      );
  });

  it('atomically changes the password and invalidates sessions and reset tokens', async () => {
    const email = randomUUID() + '@example.test';
    const user = await prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(password, 4),
        emailVerifiedAt: new Date(),
      },
    });
    const token = randomBytes(32).toString('hex');
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        tokenHash: hash(token),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });
    const login = await http()
      .post('/auth/login')
      .send({ email, password })
      .expect(201);
    const auth = 'Bearer ' + (login.body as AuthTokens).accessToken;
    const change = (currentPassword: string, newPassword: string) =>
      http()
        .patch('/users/me/password')
        .set('Authorization', auth)
        .send({ currentPassword, newPassword });
    const newPassword = 'new-fixture-password';
    await change(password, password).expect(400);
    await change('wrong-password', newPassword).expect(401);
    const results = await Promise.all([
      change(password, newPassword),
      change(password, newPassword),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual([204, 401]);
    await http()
      .post('/auth/password/reset')
      .send({ token, password })
      .expect(400);
    await http()
      .post('/auth/refresh')
      .send({ refreshToken: (login.body as AuthTokens).refreshToken })
      .expect(401);
    await http().get('/users/me').set('Authorization', auth).expect(401);
    await http()
      .post('/auth/login')
      .send({ email, password: newPassword })
      .expect(201);
  });

  it('serializes address writes and keeps ownership and one default', async () => {
    const accounts = await Promise.all(
      [1, 2].map(async () => {
        const email = randomUUID() + '@example.test';
        await prisma.user.create({
          data: {
            email,
            password: await bcrypt.hash(password, 4),
            emailVerifiedAt: new Date(),
          },
        });
        const login = await http()
          .post('/auth/login')
          .send({ email, password })
          .expect(201);
        return 'Bearer ' + (login.body as AuthTokens).accessToken;
      }),
    );
    const [auth, other] = accounts;
    const district = await prisma.district.findFirstOrThrow({
      where: { isActive: true },
    });
    const route = '/users/me/addresses';
    const data = {
      label: 'Casa',
      recipientName: 'Ana Pérez',
      phone: profile.phone,
      districtId: district.id,
      addressLine: 'Calle de prueba',
    };
    const add = () => http().post(route).set('Authorization', auth).send(data);
    const first = await add()
      .expect(201)
      .expect(({ body }) =>
        expect((body as AddressSummary).isDefault).toBe(true),
      );
    const path = route + '/' + String((first.body as AddressSummary).id);
    await http()
      .patch(path)
      .set('Authorization', auth)
      .send({ label: 'Trabajo', postalCode: '01001' })
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({ label: 'Trabajo', postalCode: '01001' }),
      );
    await http()
      .post(route)
      .set('Authorization', auth)
      .send({ ...data, districtId: 2147483647 })
      .expect(400);
    await http().get(path).set('Authorization', other).expect(404);
    await http()
      .patch(path)
      .set('Authorization', other)
      .send({ label: 'Office' })
      .expect(404);
    await http().delete(path).set('Authorization', other).expect(404);
    const created = await Promise.all(Array.from({ length: 10 }, add));
    expect(created.filter((r) => r.status === 201)).toHaveLength(9);
    expect(created.filter((r) => r.status === 409)).toHaveLength(1);
    const candidates = created.filter((r) => r.status === 201).slice(0, 2);
    await Promise.all(
      candidates.map((r) =>
        http()
          .patch(
            route + '/' + String((r.body as AddressSummary).id) + '/default',
          )
          .set('Authorization', auth)
          .expect(200),
      ),
    );
    const list = () => http().get(route).set('Authorization', auth).expect(200);
    const addresses = (await list()).body as Array<{
      id: number;
      isDefault: boolean;
    }>;
    const defaults = addresses.filter((entry) => entry.isDefault);
    expect(defaults).toHaveLength(1);
    const nonDefault = addresses.find((entry) => !entry.isDefault)!;
    await expect(
      prisma.userAddress.update({
        where: { id: nonDefault.id },
        data: { isDefault: true },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await http()
      .delete(route + '/' + defaults[0].id)
      .set('Authorization', auth)
      .expect(204);
    const after = (await list()).body as typeof addresses;
    expect(
      after.filter((entry) => entry.isDefault).map((entry) => entry.id),
    ).toEqual([(first.body as AddressSummary).id]);
  });

  it('serves the official active geography and rejects invalid identifiers', async () => {
    const provinces = (await http().get('/locations/provinces').expect(200))
      .body as Array<{ id: number; code: string }>;
    expect(provinces.map((entry) => entry.code)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
    ]);
    const cantons = (
      await http()
        .get('/locations/provinces/' + provinces[0].id + '/cantons')
        .expect(200)
    ).body as Array<{ id: number }>;
    await http()
      .get('/locations/cantons/' + cantons[0].id + '/districts')
      .expect(200);
    await http().get('/locations/cantons/2147483647/districts').expect(404);
    await http().get('/locations/cantons/2147483648/districts').expect(400);
    await prisma.canton.update({
      where: { id: cantons[0].id },
      data: { isActive: false },
    });
    try {
      await http()
        .get('/locations/cantons/' + cantons[0].id + '/districts')
        .expect(404);
      const visible = await http()
        .get('/locations/provinces/' + provinces[0].id + '/cantons')
        .expect(200);
      expect(visible.body).not.toContainEqual(
        expect.objectContaining({ id: cantons[0].id }),
      );
    } finally {
      await prisma.canton.update({
        where: { id: cantons[0].id },
        data: { isActive: true },
      });
    }
    expect(await prisma.canton.count()).toBe(84);
    expect(await prisma.district.count()).toBe(494);
  });
});
