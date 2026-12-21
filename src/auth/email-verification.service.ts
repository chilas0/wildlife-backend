import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PreferredLanguage } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import { AppConfig } from '../config/app.config';
import { MailService } from '../mail/mail.service';
import { renderEmailVerification } from '../mail/email-verification.template';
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
    private readonly mail: MailService,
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
    profile?: {
      firstName: string;
      preferredLanguage?: PreferredLanguage;
    } | null,
  ): Promise<void> {
    if (!this.config.mail || this.pending >= 32) return;
    this.pending++;
    try {
      await this.deliver(email, token, profile);
    } finally {
      this.pending--;
    }
  }

  private async deliver(
    email: string,
    token: string,
    profile?: {
      firstName: string;
      preferredLanguage?: PreferredLanguage;
    } | null,
  ): Promise<void> {
    const mailConfig = this.config.mail;
    if (!mailConfig) return;
    try {
      const locale = profile?.preferredLanguage
        ? profile.preferredLanguage === PreferredLanguage.ES
          ? 'es'
          : 'en'
        : profile
          ? 'es'
          : mailConfig.defaultLocale;
      await this.mail.send({
        to: email,
        ...renderEmailVerification(
          this.config.emailVerificationUrl,
          token,
          locale,
          this.config.emailVerificationSeconds,
          profile?.firstName,
        ),
      });
    } catch {
      this.logger.warn('Email verification delivery failed');
    }
  }

  resend(email: string): void {
    if (!this.config.mail || this.pending >= 32) return;
    this.pending++;
    setImmediate(() => {
      void this.reissue(email)
        .catch(() => this.logger.warn('Email verification request failed'))
        .finally(() => {
          this.pending--;
        });
    });
  }

  private async reissue(email: string) {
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
          profile: { select: { firstName: true, preferredLanguage: true } },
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
      await this.deliver(delivery.email, delivery.token, delivery.profile);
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
