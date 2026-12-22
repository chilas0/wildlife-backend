import { PrismaClient } from '@prisma/client';
import { codes, defaults } from '../src/email-templates/content';
import { publishDraft } from '../src/email-templates/email-template.service';

export async function seedEmailTemplates(db: PrismaClient) {
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(420040)`;
    for (const code of codes) {
      const existing = await tx.emailTemplate.findUnique({
        where: { code },
        select: {
          versions: {
            where: { status: 'PUBLISHED' },
            select: { version: true },
          },
        },
      });
      if (existing) {
        if (!existing.versions.length)
          console.warn('Skipped unpublished template ' + code);
        continue;
      }
      const copy = defaults[code];
      await tx.emailTemplate.create({
        data: {
          code,
          name: copy.es.title,
          description: copy.es.preheader,
          versions: {
            create: {
              version: 1,
              translations: {
                create: [
                  { language: 'ES', ...copy.es },
                  { language: 'EN', ...copy.en },
                ],
              },
            },
          },
        },
      });
      await publishDraft(tx, code, 1);
    }
  });
}
if (require.main === module) {
  const db = new PrismaClient();
  void seedEmailTemplates(db)
    .catch(() => {
      console.error('Email seed failed');
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}
