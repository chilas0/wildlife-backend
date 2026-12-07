import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  RequestPasswordResetDto,
  ResetPasswordDto,
} from './dto/password-recovery.dto';
import { PasswordRecoveryService } from './password-recovery.service';

@Controller('auth/password')
export class PasswordRecoveryController {
  constructor(private readonly recovery: PasswordRecoveryService) {}

  @Post('forgot')
  @HttpCode(202)
  request(@Body() dto: RequestPasswordResetDto): void {
    this.recovery.request(dto.email, dto.locale);
  }

  @Post('reset')
  @HttpCode(204)
  reset(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.recovery.reset(dto);
  }
}
