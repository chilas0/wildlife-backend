import { resolveLocale } from '../email-templates/content';
import { Body, Headers, Controller, HttpCode, Post } from '@nestjs/common';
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
  request(
    @Body() dto: RequestPasswordResetDto,
    @Headers('accept-language') language?: string,
  ): void {
    this.recovery.request(dto.email, resolveLocale(language ?? dto.locale));
  }

  @Post('reset')
  @HttpCode(204)
  reset(@Body() dto: ResetPasswordDto): Promise<void> {
    return this.recovery.reset(dto);
  }
}
