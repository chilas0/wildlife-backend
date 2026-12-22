import { defaults, resolveLocale, validContent, codes } from './content';
import {
  EmailTemplateService,
  PublishedTemplates,
} from './email-template.service';
import { formatDuration } from '../mail/security-email';
import { Logger } from '@nestjs/common';
describe('transactional content', () => {
  it.each([
    [86400, '24 horas', '24 hours'],
    [3600, '1 hora', '1 hour'],
    [1800, '30 minutos', '30 minutes'],
    [900, '15 minutos', '15 minutes'],
    [60, '1 minuto', '1 minute'],
    [1, '1 segundo', '1 second'],
    [5400, '1 hora y 30 minutos', '1 hour and 30 minutes'],
    [61, '1 minuto y 1 segundo', '1 minute and 1 second'],
  ] as const)('formats %i exactly', (n, es, en) => {
    expect(formatDuration(n, 'es')).toBe(es);
    expect(formatDuration(n, 'en')).toBe(en);
  });
  it('accepts the four complete defaults and only explicit substitutions', () => {
    for (const code of codes)
      for (const locale of ['es', 'en'] as const) {
        const original = defaults[code][locale];
        expect(validContent(code, locale, original)).toBe(true);
        expect(
          validContent(code, locale, { ...original, title: '{{brandName}}' }),
        ).toBe(true);
        for (const change of [
          { subject: 'abc\r\nBcc: recipient' },
          { title: '{{firstName}}' },
          { body: '{{#if active}}yes{{/if}}' },
          { body: '{{name.value}}' },
          { body: '{{other}}' },
          { body: '{{helper name}}' },
          { body: '<a>unsafe</a>' },
          { body: 'https://example.test' },
          { body: '{{{brandName}}}' },
          { title: 'a'.repeat(121) },
          { expirationText: 'never' },
          { securityNotice: ' ' },
          { buttonText: 'javascript:foo' },
        ])
          expect(validContent(code, locale, { ...original, ...change })).toBe(
            false,
          );
      }
  });
  it('uses Spanish for invalid or absent language', () => {
    for (const value of [undefined, 'fr', 'en-US', 'en,es', 'en;q=0', ''])
      expect(resolveLocale(value)).toBe('es');
    expect(resolveLocale(' EN ')).toBe('en');
  });
  it('distinguishes missing/invalid translations from infrastructure failure', async () => {
    const warn = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    try {
      const find = jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ translations: [{ language: 'ES' }] })
        .mockResolvedValueOnce({
          translations: [
            { language: 'EN', ...defaults.PASSWORD_RESET.en, title: '<bad>' },
          ],
        })
        .mockRejectedValueOnce(new Error('offline'));
      const service = new EmailTemplateService({
        find,
      } as unknown as PublishedTemplates);
      for (let i = 0; i < 3; i++)
        expect(await service.resolve('PASSWORD_RESET', 'en')).toEqual(
          defaults.PASSWORD_RESET.en,
        );
      await expect(service.resolve('PASSWORD_RESET', 'en')).rejects.toThrow(
        'offline',
      );
      expect(warn).toHaveBeenCalledTimes(3);
    } finally {
      warn.mockRestore();
    }
  });
});
