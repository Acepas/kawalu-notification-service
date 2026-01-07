export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailSendResult {
  success: boolean;
  message_id?: string;
  provider: string;
  response?: string;
  error?: string;
}

export interface IEmailProvider {
  readonly name: string;
  send(message: EmailMessage): Promise<EmailSendResult>;
  isConfigured(): boolean;
}
