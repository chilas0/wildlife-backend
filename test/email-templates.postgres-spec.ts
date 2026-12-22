import { seedEmailTemplates } from '../prisma/seed-email-templates';
import { defaults } from '../src/email-templates/content';
import {
  publish,
  EmailTemplateService,
  PublishedTemplates,
} from '../src/email-templates/email-template.service';
import { PrismaService } from '../src/prisma/prisma.service';
describe('localized templates in disposable PostgreSQL', () => {
  const db = new PrismaService();
  const code = 'EMAIL_VERIFICATION';
  const service = new EmailTemplateService(new PublishedTemplates(db));
  let templateId: number;
  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL ?? '');
    if (
      url.hostname !== '127.0.0.1' ||
      !/^\/kowo_test_[a-f0-9]+$/.test(url.pathname)
    )
      throw new Error('Isolated database required');
    await seedEmailTemplates(db);
    templateId = (await db.emailTemplate.findUniqueOrThrow({ where: { code } }))
      .id;
  });
  afterAll(() => db.$disconnect());
  const draft = (version: number) =>
    db.emailTemplateVersion.create({
      data: {
        templateId,
        version,
        translations: {
          create: [
            { language: 'ES', ...defaults[code].es },
            { language: 'EN', ...defaults[code].en, title: 'Draft ' + version },
          ],
        },
      },
    });
  it('enforces keys, immutable translations and publication completeness', async () => {
    await expect(
      db.emailTemplate.create({
        data: { code, name: 'copy', description: 'copy' },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(draft(1)).rejects.toMatchObject({ code: 'P2002' });
    const row = await db.emailTemplateVersion.create({
      data: { templateId, version: 2 },
    });
    const data = {
      versionId: row.id,
      language: 'ES' as const,
      ...defaults[code].es,
    };
    await db.emailTemplateTranslation.create({ data });
    await expect(
      db.emailTemplateTranslation.create({ data }),
    ).rejects.toMatchObject({ code: 'P2002' });
    await expect(publish(db, code, 2)).rejects.toThrow();
    await expect(
      db.emailTemplateVersion.update({
        where: { id: row.id },
        data: { status: 'PUBLISHED', publishedAt: new Date() },
      }),
    ).rejects.toThrow();
    const v = await draft(3);
    await expect(
      db.emailTemplateVersion.update({
        where: { id: v.id },
        data: { status: 'PUBLISHED', publishedAt: new Date() },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect((await service.resolve(code, 'en')).title).toBe(
      defaults[code].en.title,
    );
    await publish(db, code, 3);
    await expect(
      db.emailTemplateTranslation.updateMany({
        where: { versionId: v.id },
        data: { title: 'changed' },
      }),
    ).rejects.toThrow();
    expect((await service.resolve(code, 'en')).title).toBe('Draft 3');
  });
  it('serializes publications and keeps history and drafts across seeds', async () => {
    await draft(4);
    await draft(5);
    await draft(6);
    await Promise.all([publish(db, code, 4), publish(db, code, 5)]);
    const state = () =>
      db.emailTemplateVersion.findMany({
        where: { templateId },
        orderBy: { version: 'asc' },
        include: { translations: { orderBy: { language: 'asc' } } },
      });
    const before = await state();
    expect(before.filter((r) => r.status === 'PUBLISHED')).toHaveLength(1);
    expect(before.filter((r) => r.status === 'ARCHIVED')).toHaveLength(3);
    await seedEmailTemplates(db);
    await seedEmailTemplates(db);
    expect(await state()).toEqual(before);
    expect((await service.resolve(code, 'en')).title).toBe(
      'Draft ' + before.find((r) => r.status === 'PUBLISHED')!.version,
    );
  });
});
