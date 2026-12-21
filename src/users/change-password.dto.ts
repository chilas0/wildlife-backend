import { IsString, MinLength } from 'class-validator';
import { IsBcryptPassword } from '../auth/dto/is-bcrypt-password';

export class ChangePasswordDto {
  @IsString()
  @IsBcryptPassword()
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  @IsBcryptPassword()
  newPassword!: string;
}
