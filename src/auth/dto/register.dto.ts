import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { IsBcryptPassword } from './is-bcrypt-password';
import { ProfileDto } from '../../users/profile.dto';

export class EmailDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;
}

export class RegisterDto extends ProfileDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(8)
  @IsBcryptPassword()
  password!: string;
}
