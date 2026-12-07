import { Module } from '@nestjs/common';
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

@Module({
  imports: [
    PrismaModule,
    ConfigModule,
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
  controllers: [AuthController, PasswordRecoveryController],
  providers: [
    AuthService,
    JwtStrategy,
    PasswordRecoveryService,
    { provide: PASSWORD_RESET_DELIVERY, useValue: null },
  ],
})
export class AuthModule {}
