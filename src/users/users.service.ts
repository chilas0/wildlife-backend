import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PreferredCurrency, PreferredLanguage, Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { revokeSessions } from '../auth/verification-state';
import { lockUser } from '../prisma/lock-user';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './profile.dto';
import type { ChangePasswordDto } from './change-password.dto';

const select = {
  id: true,
  email: true,
  emailVerifiedAt: true,
  createAt: true,
  updatedAt: true,
  profile: {
    select: {
      firstName: true,
      lastName: true,
      phone: true,
      preferredLanguage: true,
      preferredCurrency: true,
      updatedAt: true,
    },
  },
} satisfies Prisma.UserSelect;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async get(id: number, tx: Prisma.TransactionClient = this.prisma) {
    const user = await tx.user.findUnique({ where: { id }, select });
    if (!user) throw new UnauthorizedException();
    const { profile } = user;
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerifiedAt !== null,
      firstName: profile?.firstName ?? null,
      lastName: profile?.lastName ?? null,
      phone: profile?.phone ?? null,
      preferredLanguage: profile?.preferredLanguage ?? PreferredLanguage.ES,
      preferredCurrency: profile?.preferredCurrency ?? PreferredCurrency.CRC,
      profileCompleted: Boolean(profile),
      createdAt: user.createAt,
      updatedAt: new Date(
        Math.max(+user.updatedAt, +(profile?.updatedAt ?? user.updatedAt)),
      ),
    };
  }

  update(id: number, dto: UpdateProfileDto) {
    const { firstName, lastName, phone, preferredLanguage, preferredCurrency } =
      dto;
    const data = {
      firstName,
      lastName,
      phone,
      preferredLanguage,
      preferredCurrency,
    };
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockUser(tx, id))) throw new UnauthorizedException();
      const profile = await tx.userProfile.findUnique({
        where: { userId: id },
        select: { id: true },
      });
      if (profile) {
        await tx.userProfile.update({ where: { userId: id }, data });
      } else {
        if (!firstName || !lastName || !phone)
          throw new BadRequestException('Profile details required');
        await tx.userProfile.create({
          data: { ...data, userId: id, firstName, lastName, phone },
        });
      }
      return this.get(id, tx);
    });
  }

  async changePassword(id: number, sessionId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { password: true },
    });
    if (!user || !(await bcrypt.compare(dto.currentPassword, user.password))) {
      throw new UnauthorizedException();
    }
    if (await bcrypt.compare(dto.newPassword, user.password))
      throw new BadRequestException();
    const password = await bcrypt.hash(dto.newPassword, 12);

    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, id);
      const now = new Date();
      const changed = await tx.user.updateMany({
        where: {
          id,
          password: user.password,
          isActive: true,
          emailVerifiedAt: { not: null },
          sessions: { some: { id: sessionId, expiresAt: { gt: now } } },
        },
        data: { password },
      });
      if (changed.count !== 1) throw new UnauthorizedException();
      await tx.passwordReset.updateMany({
        where: { userId: id, usedAt: null },
        data: { usedAt: now },
      });
      await revokeSessions(tx, id, now);
    });
  }
}
