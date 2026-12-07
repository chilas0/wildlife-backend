import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'Invalid refresh token format',
  })
  refreshToken!: string;
}
