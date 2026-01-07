import { IWhatsAppProvider, WhatsAppMessage, WhatsAppSendResult } from './whatsapp.interface';
import { getConfig } from '../../config';
import { logger } from '../../logging';

export class FonnteWhatsAppProvider implements IWhatsAppProvider {
  readonly name = 'fonnte';
  private readonly baseUrl = 'https://api.fonnte.com/send';

  isConfigured(): boolean {
    const config = getConfig();
    return !!config.FONNTE_API_KEY;
  }

  async send(message: WhatsAppMessage): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.name,
        error: 'Fonnte API key not configured',
      };
    }

    const config = getConfig();

    try {
      // Normalize phone number (remove leading 0, add 62 if needed)
      const phone = this.normalizePhoneNumber(message.to);

      const formData = new FormData();
      formData.append('target', phone);
      formData.append('message', message.message);

      if (config.FONNTE_DEVICE_ID) {
        formData.append('device', config.FONNTE_DEVICE_ID);
      }

      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          Authorization: config.FONNTE_API_KEY!,
        },
        body: formData,
      });

      const data = await response.json();

      if (!data.status) {
        throw new Error(data.reason || data.detail || 'Fonnte API error');
      }

      logger.info('fonnte-provider', 'WhatsApp message sent', {
        to: phone,
        message_id: data.id,
      });

      return {
        success: true,
        message_id: data.id,
        provider: this.name,
        response: JSON.stringify(data),
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error('fonnte-provider', 'Failed to send WhatsApp message', {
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

    // Handle Indonesian numbers
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    } else if (!cleaned.startsWith('62')) {
      cleaned = '62' + cleaned;
    }

    return cleaned;
  }
}

