import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { IsBcryptPassword } from './is-bcrypt-password';

export class RegisterDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(8)
  @IsBcryptPassword()
  password!: string;
}
