import { Document } from 'mongoose';

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  WHATSAPP = 'WHATSAPP',
}

export enum NotificationStatus {
  PENDING = 'PENDING',
  SENT = 'SENT',
  FAILED = 'FAILED',
  DELIVERED = 'DELIVERED',
}

export enum NotificationType {
  // Order notifications
  ORDER_CREATED = 'ORDER_CREATED',
  ORDER_PAID = 'ORDER_PAID',
  ORDER_COMPLETED = 'ORDER_COMPLETED',
  ORDER_CANCELLED = 'ORDER_CANCELLED',
  ORDER_EXPIRED = 'ORDER_EXPIRED',

  // Payment notifications
  PAYMENT_PENDING = 'PAYMENT_PENDING',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  PAYMENT_EXPIRED = 'PAYMENT_EXPIRED',

  // Redeem notifications
  REDEEM_CODE_SENT = 'REDEEM_CODE_SENT',
  REDEEM_SUCCESS = 'REDEEM_SUCCESS',

  // User notifications
  WELCOME = 'WELCOME',
  PASSWORD_RESET = 'PASSWORD_RESET',
  VERIFICATION = 'VERIFICATION',

  // Generic
  CUSTOM = 'CUSTOM',
}

export interface INotificationLog extends Document {
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  subject?: string;
  content: string;
  template_id?: string;
  template_data?: Record<string, unknown>;
  status: NotificationStatus;
  provider: string;
  provider_response?: string;
  error_message?: string;
  retry_count: number;
  metadata?: Record<string, unknown>;
  tenant_id: string;
  created_at: Date;
  sent_at?: Date;
}

export interface SendEmailDTO {
  to: string;
  subject: string;
  body: string;
  html?: string;
  template_id?: string;
  template_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface SendWhatsAppDTO {
  to: string;
  message: string;
  template_id?: string;
  template_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface SendNotificationDTO {
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  subject?: string;
  content?: string;
  template_id?: string;
  template_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export interface NotificationResult {
  success: boolean;
  notification_id?: string;
  provider: string;
  provider_response?: string;
  error?: string;
}

