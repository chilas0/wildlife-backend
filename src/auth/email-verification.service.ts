import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import type { MailLocale } from '../config/mail.config';
import { createHash, randomBytes } from 'node:crypto';
import { AppConfig } from '../config/app.config';
import { SecurityMailer } from '../mail/security-email';
import { lockUser } from '../prisma/lock-user';
import { PrismaService } from '../prisma/prisma.service';
import { finalizeVerification } from './verification-state';

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);
  private pending = 0;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: AppConfig,
    private readonly mail: SecurityMailer,
  ) {}

  issue(now = new Date()) {
    const token = randomBytes(32).toString('hex');
    return {
      token,
      data: {
        tokenHash: digest(token),
        createdAt: now,
        expiresAt: new Date(
          now.getTime() + this.config.emailVerificationSeconds * 1000,
        ),
      },
    };
  }

  async send(
    email: string,
    token: string,
    locale: MailLocale,
    firstName?: string,
  ): Promise<void> {
    if (!this.config.mail || this.pending >= 32) return;
    this.pending++;
    try {
      await this.deliver(email, token, locale, firstName);
    } finally {
      this.pending--;
    }
  }

  private async deliver(
    email: string,
    token: string,
    locale: MailLocale,
    firstName?: string,
  ): Promise<void> {
    const mailConfig = this.config.mail;
    if (!mailConfig) return;
    try {
      await this.mail.send(email, {
        code: 'EMAIL_VERIFICATION',
        base: this.config.emailVerificationUrl,
        token,
        locale,
        seconds: this.config.emailVerificationSeconds,
        firstName,
      });
    } catch {
      this.logger.warn('Email verification delivery failed');
    }
  }

  resend(email: string, locale: MailLocale): void {
    if (!this.config.mail || this.pending >= 32) return;
    this.pending++;
    setImmediate(() => {
      void this.reissue(email, locale)
        .catch(() => this.logger.warn('Email verification request failed'))
        .finally(() => {
          this.pending--;
        });
    });
  }

  private async reissue(email: string, locale: MailLocale) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (!user) return;

    const delivery = await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, user.id);
      const current = await tx.user.findUnique({
        where: { id: user.id, email, isActive: true, emailVerifiedAt: null },
        select: {
          email: true,
          profile: { select: { firstName: true } },
        },
      });
      if (!current) return;
      const now = new Date();
      const recent = await tx.emailVerificationToken.count({
        where: {
          userId: user.id,
          createdAt: { gt: new Date(now.getTime() - 60_000) },
        },
      });
      if (recent) return;
      const { token, data } = this.issue(now);
      await tx.emailVerificationToken.updateMany({
        where: { userId: user.id, usedAt: null, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.emailVerificationToken.create({
        data: { ...data, userId: user.id },
      });
      return { ...current, token };
    });
    if (delivery)
      await this.deliver(
        delivery.email,
        delivery.token,
        locale,
        delivery.profile?.firstName,
      );
  }

  async verify(token: string) {
    const tokenHash = digest(token);
    const invalid = () => new BadRequestException('Invalid verification token');
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
      select: { userId: true },
    });
    if (!record) throw invalid();

    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, record.userId);
      const now = new Date();
      const consumed = await tx.emailVerificationToken.updateMany({
        where: {
          tokenHash,
          usedAt: null,
          revokedAt: null,
          expiresAt: { gt: now },
          user: { isActive: true, emailVerifiedAt: null },
        },
        data: { usedAt: now },
      });
      if (consumed.count !== 1) throw invalid();
      await finalizeVerification(tx, record.userId, now);
    });
  }
}
