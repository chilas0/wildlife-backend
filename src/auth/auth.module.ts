import { Module } from '@nestjs/common';
import { EmailVerificationController } from './email-verification.controller';
import { EmailVerificationService } from './email-verification.service';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AppConfig } from '../config/app.config';
import { ConfigModule } from '../config/config.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordRecoveryController } from './password-recovery.controller';
import {
  PASSWORD_RESET_DELIVERY,
  PasswordRecoveryService,
} from './password-recovery.service';
import { JwtStrategy } from './jwt.strategy';
import { MailModule } from '../mail/mail.module';
import { MailService } from '../mail/mail.service';
import { renderPasswordReset } from '../mail/password-reset.template';
import type { PasswordResetDelivery } from './password-recovery.service';

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
    MailModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({
        secret: config.jwtSecret,
        signOptions: {
          algorithm: 'HS256',
          expiresIn: config.accessTokenSeconds,
          ...(config.jwtIssuer && config.jwtAudience
            ? { issuer: config.jwtIssuer, audience: config.jwtAudience }
            : {}),
        },
      }),
    }),
  ],
  controllers: [
    AuthController,
    PasswordRecoveryController,
    EmailVerificationController,
  ],
  providers: [
    AuthService,
    EmailVerificationService,
    JwtStrategy,
    PasswordRecoveryService,
    {
      provide: PASSWORD_RESET_DELIVERY,
      inject: [AppConfig, MailService],
      useFactory: (
        config: AppConfig,
        mail: MailService,
      ): PasswordResetDelivery | null => {
        const options = config.mail;
        if (!options) return null;
        return {
          send: (to, token, locale) =>
            mail.send({
              to,
              ...renderPasswordReset(
                options.passwordResetUrl,
                token,
                locale ?? options.defaultLocale,
              ),
            }),
        };
      },
    },
  ],
})
export class AuthModule {}
