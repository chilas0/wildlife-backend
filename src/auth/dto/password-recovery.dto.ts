import {
  IsEmail,
  IsIn,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { IsBcryptPassword } from './is-bcrypt-password';
import { MAIL_LOCALES, type MailLocale } from '../../config/mail.config';

export class RequestPasswordResetDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ValidateIf((dto: RequestPasswordResetDto) => dto.locale !== undefined)
  @IsIn(MAIL_LOCALES)
  locale?: MailLocale;
}

export class ResetPasswordDto {
  @IsString()
  @Matches(/^[a-f0-9]{64}$/)
  token!: string;

  @IsString()
  @MinLength(8)
  @IsBcryptPassword()
  password!: string;
}
