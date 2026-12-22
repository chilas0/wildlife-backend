import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { AppConfig } from '../config/app.config';
import type { MailLocale } from '../config/mail.config';
import { PrismaService } from '../prisma/prisma.service';
import { lockUser } from '../prisma/lock-user';
import { revokeSessions } from './verification-state';
import { ResetPasswordDto } from './dto/password-recovery.dto';

export const PASSWORD_RESET_DELIVERY = Symbol('password reset delivery');

export interface PasswordResetDelivery {
  send(
    email: string,
    token: string,
    locale?: MailLocale,
    firstName?: string,
  ): Promise<void>;
}

function digest(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class PasswordRecoveryService {
  private readonly logger = new Logger(PasswordRecoveryService.name);
  private pending = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    @Optional()
    @Inject(PASSWORD_RESET_DELIVERY)
    private readonly delivery?: PasswordResetDelivery,
  ) {}

  request(email: string, locale?: MailLocale): void {
    const delivery = this.delivery;
    const ttl = this.config.passwordResetSeconds;
    if (!delivery || !ttl || this.pending >= 32) {
      throw new ServiceUnavailableException('Password recovery is unavailable');
    }
    this.pending += 1;
    setImmediate(() => {
      void this.deliver(email, locale, ttl, delivery)
        .catch(() => this.logger.warn('Password recovery processing failed'))
        .finally(() => {
          this.pending -= 1;
        });
    });
  }

  private async deliver(
    email: string,
    locale: MailLocale | undefined,
    ttl: number,
    delivery: PasswordResetDelivery,
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email, isActive: true },
      select: {
        id: true,
        email: true,
        password: true,
        profile: { select: { firstName: true } },
      },
    });
    if (!user) {
      return;
    }
    const token = randomBytes(32).toString('hex');
    const reset = {
      tokenHash: digest(token),
      expiresAt: new Date(Date.now() + ttl * 1000),
      usedAt: null,
    };
    const issued = await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const current = await tx.user.findUnique({
        where: { id: user.id, email, isActive: true, password: user.password },
        select: { id: true },
      });
      if (!current) return false;
      await tx.passwordReset.upsert({
        where: { userId: user.id },
        update: reset,
        create: { userId: user.id, ...reset },
      });
      return true;
    });
    if (issued)
      await delivery.send(user.email, token, locale, user.profile?.firstName);
  }

  async reset({ token, password }: ResetPasswordDto): Promise<void> {
    const tokenHash = digest(token);
    const reset = await this.prisma.passwordReset.findUnique({
      where: { tokenHash },
      select: { userId: true },
    });
    if (!reset) {
      throw new BadRequestException('Invalid reset token');
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.updateMany({
        where: { id: reset.userId, isActive: true },
        data: { password: passwordHash },
      });
      const now = new Date();
      const consumed = await tx.passwordReset.updateMany({
        where: {
          userId: reset.userId,
          tokenHash,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });
      if (user.count !== 1 || consumed.count !== 1) {
        throw new BadRequestException('Invalid reset token');
      }
      await revokeSessions(tx, reset.userId, now);
    });
  }
}
