import { AppConfig } from './app.config';

describe('AppConfig', () => {
  const original = process.env;
  beforeEach(() => {
    process.env = {
      NODE_ENV: 'test',
      JWT_SECRET: 'test-only-secret-with-sufficient-length',
      JWT_EXPIRES_IN: '60',
      REFRESH_TOKEN_TTL_SECONDS: '600',
      DATABASE_URL: 'postgresql://localhost/kowo_test',
    };
  });

  afterEach(() => {
    process.env = original;
  });

  it('validates configuration without including malformed values in errors', () => {
    process.env.DATABASE_URL = 'bad-database-value';
    expect(() => new AppConfig()).toThrow(
      /^Invalid configuration for DATABASE_URL$/,
    );
  });

  it.each(['JWT_SECRET', 'JWT_EXPIRES_IN', 'REFRESH_TOKEN_TTL_SECONDS'])(
    'rejects missing %s',
    (name) => {
      delete process.env[name];
      expect(() => new AppConfig()).toThrow(
        'Invalid configuration for ' + name,
      );
    },
  );

  it('enforces an exact HTTPS origin in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.EMAIL_VERIFICATION_URL =
      'https://store.example.test/verify-email';
    process.env.CORS_ORIGINS = 'http://store.example.test';
    expect(() => new AppConfig()).toThrow(
      'Invalid configuration for CORS_ORIGINS',
    );
    process.env.CORS_ORIGINS = 'https://store.example.test';
    expect(new AppConfig().corsOrigins).toEqual(['https://store.example.test']);
  });
});
