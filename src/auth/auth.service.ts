import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { AppConfig } from '../config/app.config';
import { PrismaService } from '../prisma/prisma.service';
import { RegistrationResponse, TokenResponse } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';

const fallbackPassword = bcrypt.hash(randomBytes(32).toString('hex'), 12);

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  async register(dto: RegisterDto): Promise<RegistrationResponse> {
    const password = await bcrypt.hash(dto.password, 12);
    try {
      const user = await this.prisma.user.create({
        data: { email: dto.email, password, role: Role.CLIENT },
        select: { id: true, email: true },
      });
      return new RegistrationResponse(user.id, user.email);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Registration could not be completed');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<TokenResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      select: { id: true, isActive: true, password: true },
    });
    const valid = await bcrypt.compare(
      dto.password,
      user?.password ?? (await fallbackPassword),
    );
    if (!valid || !user?.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const refreshToken = randomBytes(32).toString('hex');
    const session = await this.prisma.$transaction(async (tx) => {
      const current = await tx.$queryRaw<{ id: number }[]>(
        Prisma.sql`SELECT "id" FROM "User" WHERE "id" = ${user.id} AND "isActive" AND "password" = ${user.password} FOR UPDATE`,
      );
      if (current.length !== 1) {
        throw new UnauthorizedException('Invalid credentials');
      }
      return tx.authSession.create({
        data: {
          userId: user.id,
          refreshTokenHash: hashToken(refreshToken),
          expiresAt: new Date(
            Date.now() + this.config.refreshTokenSeconds * 1000,
          ),
        },
        select: { id: true },
      });
    });
    return this.issueTokens(user.id, session.id, refreshToken);
  }

  async refresh(dto: RefreshTokenDto): Promise<TokenResponse> {
    const currentHash = hashToken(dto.refreshToken);
    const session = await this.prisma.authSession.findUnique({
      where: { refreshTokenHash: currentHash },
      select: { id: true, userId: true },
    });
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const refreshToken = randomBytes(32).toString('hex');
    const result = await this.prisma.authSession.updateMany({
      where: {
        id: session.id,
        refreshTokenHash: currentHash,
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      data: { refreshTokenHash: hashToken(refreshToken) },
    });
    if (result.count !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    return this.issueTokens(session.userId, session.id, refreshToken);
  }

  async revokeSessions(userId: number, sessionId?: number): Promise<void> {
    const now = new Date();
    await this.prisma.authSession.updateMany({
      where: { id: sessionId, userId, expiresAt: { gt: now } },
      data: { expiresAt: now },
    });
  }

  private issueTokens(
    userId: number,
    sessionId: number,
    refreshToken: string,
  ): TokenResponse {
    return new TokenResponse(
      this.jwt.sign({ sub: userId, sid: sessionId }),
      refreshToken,
    );
  }
}
