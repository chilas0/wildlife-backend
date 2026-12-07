import { Inject, Injectable } from '@nestjs/common';
import { isEmail } from 'class-validator';
import {
  MAIL_TRANSPORT,
  MailMessage,
  MailTransport,
  MailTransportError,
} from './mail.transport';

@Injectable()
export class MailService {
  constructor(
    @Inject(MAIL_TRANSPORT) private readonly transport: MailTransport | null,
  ) {}

  async send(message: MailMessage): Promise<void> {
    if (
      !this.transport ||
      !isEmail(message.to) ||
      /[\r\n]/.test(message.to + message.subject)
    ) {
      throw new MailTransportError();
    }
    await this.transport.send(message);
  }

  async verify(): Promise<void> {
    if (!this.transport) throw new MailTransportError();
    await this.transport.verify();
  }
}
