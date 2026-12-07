import { MaxLength, IsEmail, IsString, Matches } from 'class-validator';
import { IsBcryptPassword } from './is-bcrypt-password';

export class LoginDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @Matches(/[\s\S]/)
  @IsBcryptPassword()
  password!: string;
}
