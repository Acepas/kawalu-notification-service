export interface WhatsAppMessage {
  to: string; // Phone number in international format
  message: string;
}

export interface WhatsAppSendResult {
  success: boolean;
  message_id?: string;
  provider: string;
  response?: string;
  error?: string;
}

export interface IWhatsAppProvider {
  readonly name: string;
  send(message: WhatsAppMessage): Promise<WhatsAppSendResult>;
  isConfigured(): boolean;
}

