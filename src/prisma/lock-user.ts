import { Prisma } from '@prisma/client';

export async function lockUser(tx: Prisma.TransactionClient, userId: number) {
  const rows = await tx.$queryRaw<{ id: number }[]>`
    SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
  `;
  return rows.length === 1;
}
