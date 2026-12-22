import { resolveLocale } from '../email-templates/content';
import { Body, Headers, Controller, HttpCode, Post } from '@nestjs/common';
import { Matches } from 'class-validator';
import { EmailDto } from './dto/register.dto';
import { EmailVerificationService } from './email-verification.service';

class VerifyEmailDto {
  @Matches(/^[a-f0-9]{64}$/)
  token!: string;
}

@Controller('auth/email')
export class EmailVerificationController {
  constructor(private readonly verification: EmailVerificationService) {}

  @Post('verify')
  @HttpCode(200)
  async verify(@Body() { token }: VerifyEmailDto) {
    await this.verification.verify(token);
    return { message: 'EMAIL_VERIFIED_SUCCESSFULLY' };
  }

  @Post('resend')
  @HttpCode(202)
  resend(
    @Body() { email }: EmailDto,
    @Headers('accept-language') language?: string,
  ) {
    this.verification.resend(email, resolveLocale(language));
    return { message: 'EMAIL_VERIFICATION_REQUEST_PROCESSED' };
  }
}
