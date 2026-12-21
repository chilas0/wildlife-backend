import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RegisterDto } from './register.dto';

const input = {
  firstName: ' María ',
  lastName: 'O’Connor Rodríguez',
  phone: '+506 (8888) 8888',
  email: 'Maria@example.test',
  password: 'fixture-password',
};

describe('Registration validation', () => {
  const validateDto = (data: object) =>
    validate(plainToInstance(RegisterDto, data), {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

  it('normalizes international names and phone while preserving email casing', async () => {
    const dto = plainToInstance(RegisterDto, input);
    expect(await validateDto(input)).toEqual([]);
    expect(dto).toMatchObject({
      firstName: 'María',
      phone: '+50688888888',
      email: input.email,
    });
  });

  it.each([
    ['firstName', undefined],
    ['lastName', undefined],
    ['phone', undefined],
    ['phone', '88888888'],
    ['email', 'invalid'],
    ['email', undefined],
    ['password', undefined],
    ['preferredLanguage', 'FR'],
    ['preferredCurrency', 'EUR'],
    ['preferredCurrency', null],
    ['role', 'ADMIN'],
  ])('rejects invalid %s', async (field, value) => {
    const errors = await validateDto({ ...input, [field]: value });
    expect(errors.map((error) => error.property)).toEqual([field]);
  });
});
