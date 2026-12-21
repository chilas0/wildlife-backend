import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { PreferredCurrency, PreferredLanguage } from '@prisma/client';

export const whenProvided = (_object: object, value: unknown) =>
  value !== undefined;
export const trimText = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
export const normalizePhone = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().replace(/[ ().-]/g, '') : value;
export const internationalPhone = /^\+[1-9][0-9]{7,14}$/;

export class ProfileDto {
  @Transform(trimText)
  @IsString()
  @MaxLength(100)
  @Matches(/^\p{L}[\p{L}\p{M}\p{Zs}'’.-]*$/u)
  firstName!: string;

  @Transform(trimText)
  @IsString()
  @MaxLength(100)
  @Matches(/^\p{L}[\p{L}\p{M}\p{Zs}'’.-]*$/u)
  lastName!: string;

  @Transform(normalizePhone)
  @Matches(internationalPhone)
  phone!: string;

  @ValidateIf(whenProvided)
  @IsEnum(PreferredLanguage)
  preferredLanguage?: PreferredLanguage;

  @ValidateIf(whenProvided)
  @IsEnum(PreferredCurrency)
  preferredCurrency?: PreferredCurrency;
}

export class UpdateProfileDto implements Partial<ProfileDto> {
  @ValidateIf(whenProvided)
  @Transform(trimText)
  @IsString()
  @MaxLength(100)
  @Matches(/^\p{L}[\p{L}\p{M}\p{Zs}'’.-]*$/u)
  firstName?: string;

  @ValidateIf(whenProvided)
  @Transform(trimText)
  @IsString()
  @MaxLength(100)
  @Matches(/^\p{L}[\p{L}\p{M}\p{Zs}'’.-]*$/u)
  lastName?: string;

  @ValidateIf(whenProvided)
  @Transform(normalizePhone)
  @Matches(internationalPhone)
  phone?: string;

  @ValidateIf(whenProvided)
  @IsEnum(PreferredLanguage)
  preferredLanguage?: PreferredLanguage;

  @ValidateIf(whenProvided)
  @IsEnum(PreferredCurrency)
  preferredCurrency?: PreferredCurrency;
}
