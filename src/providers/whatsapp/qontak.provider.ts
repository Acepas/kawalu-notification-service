import {
  IWhatsAppProvider,
  WhatsAppMessage,
  WhatsAppSendResult,
} from './whatsapp.interface';
import { getConfig } from '../../config';
import { logger } from '../../logging';

interface QontakSendMessagePayload {
  room_id: string;
  type: 'text' | 'image' | 'document' | 'video' | 'audio';
  text?: string;
  url?: string;
  filename?: string;
}

interface QontakResponse {
  status: string;
  data?: {
    id: string;
    type: string;
    status: string;
  };
  error?: {
    code: number;
    messages: string[];
  };
}

interface QontakTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  created_at?: number;
}

export interface QontakMessageWithRoom extends WhatsAppMessage {
  room_id: string;
}

export class QontakWhatsAppProvider implements IWhatsAppProvider {
  readonly name = 'qontak';
  private readonly baseUrl: string;
  private readonly authUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly channelId: string;

  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor() {
    const config = getConfig();
    this.baseUrl =
      config.QONTAK_BASE_URL || 'https://service-chat.qontak.com/api/open/v1';
    this.authUrl =
      config.QONTAK_AUTH_URL || 'https://service-chat.qontak.com/oauth/token';
    this.clientId = config.QONTAK_CLIENT_ID || '';
    this.clientSecret = config.QONTAK_CLIENT_SECRET || '';
    this.channelId = config.QONTAK_CHANNEL_ID || '';
  }

  isConfigured(): boolean {
    return !!(this.clientId && this.clientSecret);
  }

  /**
   * Get access token using OAuth2 client credentials
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid (with 5 min buffer)
    if (this.accessToken && Date.now() < this.tokenExpiresAt - 300000) {
      return this.accessToken;
    }

    logger.info('qontak', 'Fetching new access token...');

    const response = await fetch(this.authUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get access token: ${errorText}`);
    }

    const data = (await response.json()) as QontakTokenResponse;
    this.accessToken = data.access_token;
    // Set expiry (default 1 hour if not provided)
    this.tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;

    logger.info('qontak', 'Access token obtained', {
      expires_in: data.expires_in,
    });

    return this.accessToken;
  }

  /**
   * Standard send - requires room_id in message
   * Note: For Qontak, you should use sendToRoom() instead
   */
  async send(_message: WhatsAppMessage): Promise<WhatsAppSendResult> {
    return {
      success: false,
      provider: this.name,
      error: 'Qontak requires room_id. Use sendToRoom() method instead.',
    };
  }

  /**
   * Send message to an existing room (session)
   */
  async sendToRoom(
    message: QontakMessageWithRoom
  ): Promise<WhatsAppSendResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        provider: this.name,
        error: 'Qontak client_id and client_secret not configured',
      };
    }

    try {
      // Get OAuth access token
      const token = await this.getAccessToken();

      const payload: QontakSendMessagePayload = {
        room_id: message.room_id,
        type: 'text',
        text: message.message,
      };

      const response = await fetch(`${this.baseUrl}/messages/whatsapp/bot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as QontakResponse;

      if (!response.ok || data.status === 'error') {
        const errorMsg =
          data.error?.messages?.join(', ') || 'Failed to send message';
        logger.error('qontak', 'Failed to send WhatsApp', { error: errorMsg });
        return {
          success: false,
          provider: this.name,
          error: errorMsg,
        };
      }

      logger.info('qontak', 'WhatsApp sent successfully', {
        room_id: message.room_id,
        message_id: data.data?.id,
      });

      return {
        success: true,
        message_id: data.data?.id,
        provider: this.name,
        response: JSON.stringify(data),
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      logger.error('qontak', 'Error sending WhatsApp', { error: errorMsg });
      return {
        success: false,
        provider: this.name,
        error: errorMsg,
      };
    }
  }

  /**
   * Send template message (HSM) - for outbound without session
   * Note: This requires pre-approved template from WhatsApp
   */
  async sendTemplate(params: {
    to: string;
    to_name?: string;
    template_id: string;
    language?: string;
    parameters?: { body?: Array<{ key: string; value: string }> };
  }): Promise<WhatsAppSendResult> {
    if (!this.isConfigured() || !this.channelId) {
      return {
        success: false,
        provider: this.name,
        error:
          'Qontak not properly configured (missing credentials or channel_id)',
      };
    }

    try {
      // Get OAuth access token
      const token = await this.getAccessToken();

      const payload = {
        to_number: this.normalizePhoneNumber(params.to),
        to_name: params.to_name || 'Customer',
        message_template_id: params.template_id,
        channel_integration_id: this.channelId,
        language: { code: params.language || 'id' },
        parameters: params.parameters,
      };

      const response = await fetch(
        `${this.baseUrl}/broadcasts/whatsapp/direct`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = (await response.json()) as QontakResponse;

      if (!response.ok || data.status === 'error') {
        const errorMsg =
          data.error?.messages?.join(', ') || 'Failed to send template';
        logger.error('qontak', 'Failed to send template', { error: errorMsg });
        return { success: false, provider: this.name, error: errorMsg };
      }

      logger.info('qontak', 'Template sent successfully', {
        to: params.to,
        template_id: params.template_id,
      });

      return {
        success: true,
        message_id: data.data?.id,
        provider: this.name,
        response: JSON.stringify(data),
      };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      logger.error('qontak', 'Error sending template', { error: errorMsg });
      return {
        success: false,
        provider: this.name,
        error: errorMsg,
      };
    }
  }

  private normalizePhoneNumber(phone: string): string {
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    } else if (!cleaned.startsWith('62')) {
      cleaned = '62' + cleaned;
    }
    return cleaned;
  }
}
