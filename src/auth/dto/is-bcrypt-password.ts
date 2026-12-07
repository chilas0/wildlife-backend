import { ValidateBy } from 'class-validator';

export function IsBcryptPassword(): PropertyDecorator {
  return ValidateBy({
    name: 'isBcryptPassword',
    validator: {
      validate: (value: unknown) =>
        typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= 72,
      defaultMessage: () => 'Password must be at most 72 UTF-8 bytes',
    },
  });
}
