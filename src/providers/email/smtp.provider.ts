import nodemailer, { Transporter } from 'nodemailer';
import { IEmailProvider, EmailMessage, EmailSendResult } from './email.interface';
import { getConfig } from '../../config';
import { logger } from '../../logging';

export class SmtpEmailProvider implements IEmailProvider {
  readonly name = 'smtp';
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter {
    if (!this.transporter) {
      const config = getConfig();

      this.transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_SECURE,
        auth: {
          user: config.SMTP_USER,
          pass: config.SMTP_PASSWORD,
        },
      });
    }

    return this.transporter;
  }

  isConfigured(): boolean {
    const config = getConfig();
    return !!(config.SMTP_USER && config.SMTP_PASSWORD);
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.name,
        error: 'SMTP not configured',
      };
    }

    const config = getConfig();

    try {
      const info = await this.getTransporter().sendMail({
        from: `"${config.SMTP_FROM_NAME}" <${config.SMTP_FROM_EMAIL}>`,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });

      logger.info('smtp-provider', 'Email sent successfully', {
        message_id: info.messageId,
        to: message.to,
      });

      return {
        success: true,
        message_id: info.messageId,
        provider: this.name,
        response: JSON.stringify(info),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('smtp-provider', 'Failed to send email', {
        to: message.to,
        error: errorMessage,
      });

      return {
        success: false,
        provider: this.name,
        error: errorMessage,
      };
    }
  }
}

