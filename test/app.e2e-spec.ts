import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureHttp } from '../src/common/http/configure-http';
import { AppConfig } from '../src/config/app.config';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Public HTTP boundary', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(AppConfig)
      .useValue({
        jwtSecret: 'test-only-key-not-used-outside-this-suite',
        accessTokenSeconds: 60,
        refreshTokenSeconds: 600,
        corsOrigins: ['https://store.example.test'],
      })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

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

  it.each(['/events', '/events/admin', '/events/1', '/photos'])(
    'returns 404 for retired route %s',
    async (path) => {
      await request(app.getHttpServer()).get(path).expect(404);
    },
  );

  it('requires valid authentication and returns sanitized errors with correlation', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .expect(401);
    expect(response.body).toEqual({
      statusCode: 401,
      code: 'UNAUTHORIZED',
      message: 'Authentication failed',
      requestId: response.headers['x-request-id'],
    });
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });

  it('uses an explicit CORS allowlist', async () => {
    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Origin', 'https://store.example.test')
      .expect('Access-Control-Allow-Origin', 'https://store.example.test');
    const result = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Origin', 'https://unlisted.example.test');
    expect(result.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects oversized input with a safe error', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ password: 'a'.repeat(33 * 1024) })
      .expect(413);
    expect((response.body as { code: string }).code).toBe('BODY_TOO_LARGE');
  });

  it('limits login by connection IP and ignores client-supplied forwarded headers', async () => {
    for (let index = 0; index < 10; index += 1) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .set('X-Forwarded-For', '192.0.2.' + index)
        .send({})
        .expect(400);
    }
    await request(app.getHttpServer())
      .post('/auth/login/')
      .set('X-Forwarded-For', '192.0.2.50')
      .send({})
      .expect(429)
      .expect('Retry-After', /^\d+$/);
  });

  it('rejects a client-supplied role and multibyte passwords beyond the bcrypt limit', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email: 'alice@example.test',
        password: 'fixture-password',
        role: 'ADMIN',
      })
      .expect(400);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'alice@example.test', password: '\u670d'.repeat(25) })
      .expect(400);
  });

  it('requires a session for personal data and disables caching', async () => {
    await request(app.getHttpServer())
      .get('/users/me')
      .expect(401)
      .expect('Cache-Control', 'no-store');
    await request(app.getHttpServer()).get('/users/me/addresses').expect(401);
  });

  it('returns a generic resend response and limits the route by IP', async () => {
    for (let index = 0; index < 5; index++) {
      await request(app.getHttpServer())
        .post('/auth/email/resend')
        .send({ email: 'missing@example.test' })
        .expect(202)
        .expect({ message: 'EMAIL_VERIFICATION_REQUEST_PROCESSED' });
    }
    await request(app.getHttpServer())
      .post('/auth/email/resend')
      .send({ email: 'another@example.test' })
      .expect(429)
      .expect('Retry-After', /^\d+$/);
  });

  it('keeps recovery unavailable when a delivery adapter has not been configured', async () => {
    await request(app.getHttpServer())
      .post('/auth/password/forgot')
      .send({ email: 'alice@example.test' })
      .expect(503);
  });
});
