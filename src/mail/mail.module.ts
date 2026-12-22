import { EmailTemplateModule } from '../email-templates/email-template.service';
import { SecurityMailer } from './security-email';
import { Module } from '@nestjs/common';
import { AppConfig } from '../config/app.config';
import { ConfigModule } from '../config/config.module';
import { MailService } from './mail.service';
import { createSmtpTransport, MAIL_TRANSPORT } from './mail.transport';

@Module({
  imports: [ConfigModule, EmailTemplateModule],
  providers: [
    {
      provide: MAIL_TRANSPORT,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        config.mail ? createSmtpTransport(config.mail) : null,
    },
    MailService,
    SecurityMailer,
  ],
  exports: [MailService, SecurityMailer],
})
export class MailModule {}
