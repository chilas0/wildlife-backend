import { Logger } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import request from 'supertest';
import { configureHttp } from '../common/http/configure-http';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { AuthController } from './auth.controller';
import { EmailVerificationService } from './email-verification.service';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';

describe('Authentication response contracts', () => {
  let app: NestExpressApplication;
  let jwt: JwtService;
  const account = {
    id: 1,
    email: 'customer@example.test',
    role: Role.CLIENT,
    isActive: true,
    emailVerifiedAt: new Date(),
    password: '',
    refreshTokenHash: 'internal fixture',
    internalFlag: true,
  };
  const prisma = {
    $queryRaw: jest.fn().mockResolvedValue([{ id: 1 }]),
    user: {
      findUnique: jest.fn(),
      create: jest.fn<Promise<typeof account>, [unknown]>(),
    },
    authSession: {
      create: jest.fn().mockResolvedValue({ id: 2 }),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const transaction = (callback: (client: typeof prisma) => unknown) =>
    callback(prisma);

  beforeAll(async () => {
    const jwtSecret = 'isolated-test-signing-key';
    const jwtIssuer = 'https://api.example.test';
    const jwtAudience = 'storefront-test';
    account.password = await bcrypt.hash('fixture-password', 4);
    const module = await Test.createTestingModule({
      imports: [
        PassportModule,
        JwtModule.register({
          secret: jwtSecret,
          signOptions: {
            expiresIn: 60,
            issuer: jwtIssuer,
            audience: jwtAudience,
          },
        }),
      ],
      controllers: [AuthController],
      providers: [
        AuthService,
        {
          provide: EmailVerificationService,
          useValue: {
            issue: () => ({ token: 'fixture', data: {} }),
            send: jest.fn(),
          },
        },
        JwtStrategy,
        {
          provide: PrismaService,
          useValue: { ...prisma, $transaction: transaction },
        },
        {
          provide: AppConfig,
          useValue: {
            jwtSecret,
            jwtIssuer,
            jwtAudience,
            refreshTokenSeconds: 600,
            environment: 'test',
            corsOrigins: [],
          },
        },
      ],
    }).compile();
    jwt = module.get(JwtService);
    app = module.createNestApplication<NestExpressApplication>({
      bodyParser: false,
      logger: false,
    });
    configureHttp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('limits the profile to three public fields', async () => {
    prisma.authSession.findFirst.mockResolvedValueOnce({ user: account });
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', 'Bearer ' + jwt.sign({ sub: account.id, sid: 2 }))
      .expect(200)
      .expect({ id: account.id, email: account.email, role: account.role });
    expect(prisma.authSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        select: { user: { select: { id: true, email: true, role: true } } },
      }),
    );
  });

  it('returns the verification requirement after registration', async () => {
    prisma.user.create.mockResolvedValueOnce(account);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: account.email,
        password: 'fixture-password',
        firstName: 'Ana',
        lastName: 'Pérez',
        phone: '+506 8888-8888',
      })
      .expect(201)
      .expect({
        id: account.id,
        email: account.email,
        emailVerified: false,
        message: 'EMAIL_VERIFICATION_REQUIRED',
      });
    const input = prisma.user.create.mock.calls[0]?.[0] as {
      data: { role: Role; profile: { create: { phone: string } } };
    };
    expect(input.data.role).toBe(Role.CLIENT);
    expect(input.data.profile.create.phone).toBe('+50688888888');
  });

  it('requires verification only after checking credentials', async () => {
    prisma.user.findUnique.mockResolvedValueOnce({
      ...account,
      emailVerifiedAt: null,
    });
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: account.email, password: 'fixture-password' })
      .expect(403)
      .expect(({ body }) =>
        expect((body as { code: string }).code).toBe('EMAIL_NOT_VERIFIED'),
      );
  });

  it('limits login to the two contracted tokens', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(account);
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: account.email, password: 'fixture-password' })
      .expect(201);
    expect(response.body).toEqual({
      accessToken: expect.any(String) as unknown,
      refreshToken: expect.stringMatching(/^[a-f0-9]{64}$/) as unknown,
    });
  });

  it('returns the generic credentials error on login failure', async () => {
    prisma.user.findUnique.mockResolvedValueOnce(account);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: account.email, password: 'wrong-password' })
      .expect(401)
      .expect(({ body, headers }) => {
        expect(body).toEqual({
          statusCode: 401,
          code: 'UNAUTHORIZED',
          message: 'Authentication failed',
          requestId: headers['x-request-id'],
        });
      });
  });

  it('returns only the rotated tokens on successful refresh', async () => {
    const previousToken = '2'.repeat(64);
    prisma.authSession.findUnique.mockResolvedValueOnce({
      ...account,
      id: 2,
      userId: account.id,
    });
    prisma.authSession.updateMany.mockResolvedValueOnce({ count: 1 });

    const response = await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: previousToken })
      .expect(200);

    expect(response.body).toEqual({
      accessToken: expect.any(String) as unknown,
      refreshToken: expect.stringMatching(/^[a-f0-9]{64}$/) as unknown,
    });
    const { accessToken, refreshToken } = response.body as {
      accessToken: string;
      refreshToken: string;
    };
    expect(refreshToken).not.toBe(previousToken);
    expect(jwt.verify(accessToken)).toEqual({
      sub: account.id,
      sid: 2,
      iss: 'https://api.example.test',
      aud: 'storefront-test',
      iat: expect.any(Number) as unknown,
      exp: expect.any(Number) as unknown,
    });
    expect(prisma.authSession.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          refreshTokenHash: createHash('sha256')
            .update(refreshToken)
            .digest('hex'),
        },
      }),
    );
  });

  it('keeps sensitive fields out of HTTP errors and diagnostics', async () => {
    const password = 'synthetic-test-password';
    const sensitive = [
      password,
      account.password,
      account.refreshTokenHash,
      'synthetic-access-token',
      'synthetic-refresh-token',
      'synthetic-database-credential',
    ];
    const failure = new Error(sensitive.join(' '));
    prisma.user.findUnique.mockRejectedValueOnce(failure);
    const log = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});

    try {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: account.email, password })
        .expect(500);
      const requestId = response.headers['x-request-id'];
      expect(requestId).toMatch(/^[a-f0-9-]{36}$/);
      expect(response.body).toEqual({
        statusCode: 500,
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
        requestId,
      });
      expect(log.mock.calls).toEqual([
        ['UnhandledError requestId=' + requestId],
      ]);
      const output = response.text + JSON.stringify(log.mock.calls);
      for (const value of sensitive) {
        expect(output).not.toContain(value);
      }
    } finally {
      log.mockRestore();
    }
  });

  it('rejects expired, invalidly signed and malformed access tokens', async () => {
    const tokens = [
      jwt.sign({ sub: account.id, sid: 2 }, { expiresIn: -1 }),
      jwt.sign({ sub: account.id, sid: 2 }, { secret: 'different-test-key' }),
      jwt.sign({ sub: '1', sid: 2 }),
      jwt.sign({ sub: account.id }),
      jwt.sign({ sub: account.id, sid: 2 }, { algorithm: 'HS384' }),
      jwt.sign({ sub: account.id, sid: 2 }, { issuer: 'other-issuer' }),
      jwt.sign({ sub: account.id, sid: 2 }, { audience: 'other-audience' }),
    ];
    const lookups = prisma.authSession.findFirst.mock.calls.length;
    for (const token of tokens) {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', 'Bearer ' + token)
        .expect(401);
    }
    expect(prisma.authSession.findFirst.mock.calls).toHaveLength(lookups);
  });

  it('rejects a refresh token without a matching session', async () => {
    prisma.authSession.findUnique.mockResolvedValueOnce(null);
    await request(app.getHttpServer())
      .post('/auth/refresh')
      .send({ refreshToken: '1'.repeat(64) })
      .expect(401);
  });
});
