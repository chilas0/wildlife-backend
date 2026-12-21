import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { lockUser } from '../prisma/lock-user';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAddressDto, UpdateAddressDto } from './address.dto';

const location = { id: true, code: true, name: true } as const;
const select = {
  id: true,
  districtId: true,
  label: true,
  recipientName: true,
  phone: true,
  addressLine: true,
  postalCode: true,
  additionalInstructions: true,
  isDefault: true,
  createdAt: true,
  updatedAt: true,
  district: {
    select: {
      ...location,
      canton: { select: { ...location, province: { select: location } } },
    },
  },
} satisfies Prisma.UserAddressSelect;

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: number) {
    return this.prisma.userAddress.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
      select,
    });
  }

  async get(
    userId: number,
    id: number,
    tx: Prisma.TransactionClient = this.prisma,
  ) {
    const address = await tx.userAddress.findUnique({
      where: { id, userId },
      select,
    });
    if (!address) throw new NotFoundException();
    return address;
  }

  create(userId: number, dto: CreateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      if (!(await lockUser(tx, userId))) throw new NotFoundException();
      const count = await tx.userAddress.count({ where: { userId } });
      if (count >= 10) throw new ConflictException('Address limit reached');
      await this.checkDistrict(tx, dto.districtId);
      const isDefault = count === 0 || dto.isDefault === true;
      if (isDefault && count > 0) await this.clearDefault(tx, userId);
      return tx.userAddress.create({
        data: { ...dto, userId, isDefault },
        select,
      });
    });
  }

  update(userId: number, id: number, dto: UpdateAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      await this.get(userId, id, tx);
      if (dto.districtId !== undefined)
        await this.checkDistrict(tx, dto.districtId);
      return tx.userAddress.update({
        where: { id, userId },
        data: dto,
        select,
      });
    });
  }

  setDefault(userId: number, id: number) {
    return this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const address = await this.get(userId, id, tx);
      if (address.isDefault) return address;
      await this.clearDefault(tx, userId);
      return tx.userAddress.update({
        where: { id, userId },
        data: { isDefault: true },
        select,
      });
    });
  }

  async remove(userId: number, id: number) {
    await this.prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      const address = await this.get(userId, id, tx);
      await tx.userAddress.delete({ where: { id, userId } });
      if (!address.isDefault) return;
      const next = await tx.userAddress.findFirst({
        where: { userId },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      if (next)
        await tx.userAddress.update({
          where: { id: next.id, userId },
          data: { isDefault: true },
        });
    });
  }

  private async clearDefault(tx: Prisma.TransactionClient, userId: number) {
    await tx.userAddress.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  }

  private async checkDistrict(tx: Prisma.TransactionClient, id: number) {
    const rows = await tx.$queryRaw<{ id: number }[]>`
      SELECT d."id" FROM "District" d
      JOIN "Canton" c ON c."id" = d."cantonId"
      JOIN "Province" p ON p."id" = c."provinceId"
      WHERE d."id" = ${id} AND d."isActive" AND c."isActive" AND p."isActive"
      FOR SHARE OF d, c, p
    `;
    if (!rows.length) throw new BadRequestException('Invalid district');
  }
}
