import { Module } from '@nestjs/common';
import { AppConfig } from '../config/app.config';
import { ConfigModule } from '../config/config.module';
import { MailService } from './mail.service';
import { createSmtpTransport, MAIL_TRANSPORT } from './mail.transport';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: MAIL_TRANSPORT,
      inject: [AppConfig],
      useFactory: (config: AppConfig) =>
        config.mail ? createSmtpTransport(config.mail) : null,
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
