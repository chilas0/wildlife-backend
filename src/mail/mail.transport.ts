import { createTransport } from 'nodemailer';
import { MailConfig } from '../config/mail.config';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface MailTransport {
  send(message: MailMessage): Promise<void>;
  verify(): Promise<void>;
}

export const MAIL_TRANSPORT = Symbol('mail transport');

export class MailTransportError extends Error {
  constructor() {
    super('Mail transport unavailable');
  }
}

export function createSmtpTransport(config: MailConfig): MailTransport {
  const client = createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: config.requireTls,
    auth: config.auth,
    connectionTimeout: config.connectionTimeout,
    greetingTimeout: config.connectionTimeout,
    dnsTimeout: config.connectionTimeout,
    socketTimeout: config.socketTimeout,
    disableFileAccess: true,
    disableUrlAccess: true,
    tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
  });
  return {
    async send(message) {
      try {
        await client.sendMail({
          from: { name: config.fromName, address: config.fromAddress },
          to: { name: '', address: message.to },
          subject: message.subject,
          html: message.html,
          text: message.text,
        });
      } catch {
        throw new MailTransportError();
      }
    },
    async verify() {
      try {
        await client.verify();
      } catch {
        throw new MailTransportError();
      }
    },
  };
}
