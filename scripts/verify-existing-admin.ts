import { parseArgs } from 'node:util';
import { PrismaClient, Role } from '@prisma/client';
import { finalizeVerification } from '../src/auth/verification-state';
import { lockUser } from '../src/prisma/lock-user';

async function main() {
  const { values } = parseArgs({
    options: {
      'user-id': { type: 'string' },
      email: { type: 'string' },
      operator: { type: 'string' },
      ticket: { type: 'string' },
      'confirm-verified': { type: 'boolean' },
    },
  });
  const id = Number(values['user-id']);
  const { email, operator, ticket } = values;
  if (
    !Number.isInteger(id) ||
    id < 1 ||
    id > 2147483647 ||
    !email ||
    !operator ||
    !ticket ||
    !/^[\w.@-]{1,100}$/.test(operator) ||
    !/^[\w-]{1,100}$/.test(ticket) ||
    !values['confirm-verified']
  ) {
    throw new Error('Invalid operator confirmation');
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, id);
      const admin = await tx.user.findUnique({
        where: {
          id,
          email,
          role: Role.ADMIN,
          isActive: true,
          emailVerifiedAt: null,
        },
        select: { id: true },
      });
      if (!admin) throw new Error('Account is not eligible');
      const verifiedAt = new Date();
      await finalizeVerification(tx, id, verifiedAt);
      await tx.emailVerificationAudit.create({
        data: { userId: id, operator, ticket, verifiedAt },
      });
    });
    console.log('Administrator verification recorded.');
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch(() => {
  console.error(
    'Verification could not be recorded. Review the arguments, account status and database permissions.',
  );
  process.exitCode = 1;
});
