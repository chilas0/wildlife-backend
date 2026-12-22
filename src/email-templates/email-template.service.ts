import { Injectable, Logger, Module } from '@nestjs/common';
import type { Prisma, PrismaClient } from '@prisma/client';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import {
  Content,
  defaults,
  resolveLocale,
  TemplateCode,
  validContent,
} from './content';

@Injectable()
export class PublishedTemplates {
  constructor(private readonly db: PrismaService) {}
  find(code: TemplateCode) {
    return this.db.emailTemplateVersion.findFirst({
      where: { template: { code }, status: 'PUBLISHED' },
      select: { translations: { take: 2 } },
    });
  }
}

@Injectable()
export class EmailTemplateService {
  private readonly log = new Logger(EmailTemplateService.name);
  constructor(private readonly repo: PublishedTemplates) {}
  async resolve(code: TemplateCode, language: unknown): Promise<Content> {
    const locale = resolveLocale(language);
    const published = await this.repo.find(code);
    const content = published?.translations.find(
      (row) => row.language === locale.toUpperCase(),
    );
    if (content && validContent(code, locale, content)) return content;
    this.log.warn(
      'Template fallback: ' +
        code +
        ' ' +
        locale +
        (content ? ' invalid' : ' missing'),
    );
    return defaults[code][locale];
  }
}

export async function publishDraft(
  tx: Prisma.TransactionClient,
  code: TemplateCode,
  version: number,
) {
  const template = await tx.emailTemplate.findUniqueOrThrow({
    where: { code },
  });
  const templateId = template.id;
  await tx.$queryRaw`SELECT id FROM "EmailTemplate" WHERE id = ${templateId} FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "EmailTemplateVersion" WHERE "templateId" = ${templateId} AND version = ${version} FOR UPDATE`;
  const draft = await tx.emailTemplateVersion.findUniqueOrThrow({
    where: { templateId_version: { templateId, version } },
    include: { translations: true },
  });
  if (
    draft.status !== 'DRAFT' ||
    draft.translations.length !== 2 ||
    !draft.translations.every((row) =>
      validContent(code, resolveLocale(row.language), row),
    )
  )
    throw new Error('Invalid email draft');
  const now = new Date();
  await tx.emailTemplateVersion.updateMany({
    where: { templateId, status: 'PUBLISHED' },
    data: { status: 'ARCHIVED', archivedAt: now },
  });
  await tx.emailTemplateVersion.update({
    where: { id: draft.id, status: 'DRAFT' },
    data: { status: 'PUBLISHED', publishedAt: now },
  });
}
export function publish(db: PrismaClient, code: TemplateCode, version: number) {
  return db.$transaction((tx) => publishDraft(tx, code, version));
}

@Module({
  imports: [PrismaModule],
  providers: [PublishedTemplates, EmailTemplateService],
  exports: [EmailTemplateService],
})
export class EmailTemplateModule {}
