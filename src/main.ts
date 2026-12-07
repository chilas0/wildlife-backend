import { ConsoleLogger, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureHttp } from './common/http/configure-http';
import { AppConfig } from './config/app.config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    logger: false,
    bodyParser: false,
  });
  try {
    app.useLogger(new Logger());
    configureHttp(app);
    app.enableShutdownHooks();
    await app.listen(app.get(AppConfig).port);
  } catch (error) {
    await app.close();
    throw error;
  }
}

void bootstrap().catch((error: unknown) => {
  const message =
    error instanceof Error &&
    /^Invalid configuration for [A-Z_]+$/.test(error.message)
      ? error.message
      : 'Application startup failed';
  new ConsoleLogger('Bootstrap').error(message);
  process.exitCode = 1;
});
