import {
  IEmailProvider,
  EmailMessage,
  EmailSendResult,
} from './email.interface';
import { getConfig } from '../../config';
import { logger } from '../../logging';

export class ResendEmailProvider implements IEmailProvider {
  readonly name = 'resend';

  isConfigured(): boolean {
    const config = getConfig();
    return !!config.RESEND_API_KEY;
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.name,
        error: 'Resend API key not configured',
      };
    }

    const config = getConfig();

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: config.RESEND_FROM_EMAIL,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Resend API error');
      }

      logger.info('resend-provider', 'Email sent successfully', {
        message_id: data.id,
        to: message.to,
      });

      return {
        success: true,
        message_id: data.id,
        provider: this.name,
        response: JSON.stringify(data),
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      logger.error('resend-provider', 'Failed to send email', {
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
