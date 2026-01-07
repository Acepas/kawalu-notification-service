import { IWhatsAppProvider, WhatsAppMessage, WhatsAppSendResult } from './whatsapp.interface';
import { getConfig } from '../../config';
import { logger } from '../../logging';

export class TwilioWhatsAppProvider implements IWhatsAppProvider {
  readonly name = 'twilio';

  isConfigured(): boolean {
    const config = getConfig();
    return !!(
      config.TWILIO_ACCOUNT_SID &&
      config.TWILIO_AUTH_TOKEN &&
      config.TWILIO_WHATSAPP_FROM
    );
  }

  async send(message: WhatsAppMessage): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.name,
        error: 'Twilio credentials not configured',
      };
    }

    const config = getConfig();
    const baseUrl = `https://api.twilio.com/2010-04-01/Accounts/${config.TWILIO_ACCOUNT_SID}/Messages.json`;

    try {
      // Normalize phone number
      const phone = this.normalizePhoneNumber(message.to);

      const credentials = Buffer.from(
        `${config.TWILIO_ACCOUNT_SID}:${config.TWILIO_AUTH_TOKEN}`
      ).toString('base64');

      const body = new URLSearchParams({
        From: `whatsapp:${config.TWILIO_WHATSAPP_FROM}`,
        To: `whatsapp:${phone}`,
        Body: message.message,
      });

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: body.toString(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Twilio API error');
      }

      logger.info('twilio-provider', 'WhatsApp message sent', {
        to: phone,
        message_id: data.sid,
      });

      return {
        success: true,
        message_id: data.sid,
        provider: this.name,
        response: JSON.stringify(data),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('twilio-provider', 'Failed to send WhatsApp message', {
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

  private normalizePhoneNumber(phone: string): string {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '');

    // Ensure it starts with country code
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    }

    // Add + prefix
    return '+' + cleaned;
  }
}

