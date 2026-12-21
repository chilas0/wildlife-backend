import { Prisma } from '@prisma/client';

export async function revokeSessions(
  tx: Prisma.TransactionClient,
  userId: number,
  now: Date,
  id?: number,
) {
  await tx.authSession.updateMany({
    where: { id, userId, expiresAt: { gt: now } },
    data: { expiresAt: now },
  });
}

export async function finalizeVerification(
  tx: Prisma.TransactionClient,
  userId: number,
  now: Date,
) {
  await tx.user.update({
    where: { id: userId },
    data: { emailVerifiedAt: now },
  });
  await tx.emailVerificationToken.updateMany({
    where: { userId, usedAt: null, revokedAt: null },
    data: { revokedAt: now },
  });
  await revokeSessions(tx, userId, now);
}
