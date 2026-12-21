import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { SessionPrincipal } from './dto/auth-response.dto';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly prisma: PrismaService,
    config: AppConfig,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.jwtSecret,
      algorithms: ['HS256'],
      issuer: config.jwtIssuer,
      audience: config.jwtAudience,
    });
  }

  async validate(payload: unknown): Promise<SessionPrincipal> {
    if (
      typeof payload !== 'object' ||
      payload === null ||
      !('sub' in payload) ||
      typeof payload.sub !== 'number' ||
      !Number.isSafeInteger(payload.sub) ||
      payload.sub < 1 ||
      !('exp' in payload) ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      !('sid' in payload) ||
      typeof payload.sid !== 'number' ||
      !Number.isSafeInteger(payload.sid) ||
      payload.sid < 1
    ) {
      throw new UnauthorizedException();
    }
    const session = await this.prisma.authSession.findFirst({
      where: {
        id: payload.sid,
        userId: payload.sub,
        expiresAt: { gt: new Date() },
        user: { isActive: true, emailVerifiedAt: { not: null } },
      },
      select: { user: { select: { id: true, email: true, role: true } } },
    });
    if (!session) {
      throw new UnauthorizedException();
    }
    const { id, email, role } = session.user;
    return { id, email, role, sessionId: payload.sid };
  }
}
