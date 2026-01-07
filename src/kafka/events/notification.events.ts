import { NotificationChannel, NotificationType } from '../../modules/notifications/notification.types';

/**
 * Event sent to notification service to trigger a notification
 */
export interface SendNotificationEvent {
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  subject?: string;
  content?: string;
  template_id?: string;
  template_data?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  tenant_id: string;
  timestamp: string;
}

/**
 * Event published when a notification is sent
 */
export interface NotificationSentEvent {
  notification_id: string;
  channel: NotificationChannel;
  type: NotificationType;
  recipient: string;
  status: 'SENT' | 'FAILED';
  provider: string;
  error?: string;
  tenant_id: string;
  timestamp: string;
}

/**
 * Event from order services when order is created
 */
export interface OrderCreatedEvent {
  order_id: string;
  order_ref: string;
  service: string;
  phone_number: string;
  email?: string;
  customer_name?: string;
  amount: number;
  payment_url?: string;
  expiry_time?: string;
  tenant_id: string;
  timestamp: string;
}

/**
 * Event from payment service when payment status changes
 */
export interface PaymentCompletedEvent {
  order_id: string;
  order_ref: string;
  service: string;
  phone_number: string;
  email?: string;
  customer_name?: string;
  amount: number;
  payment_method?: string;
  paid_at: string;
  tenant_id: string;
  timestamp: string;
}

/**
 * Event from marketplace when redeem code is generated
 */
export interface RedeemCodeGeneratedEvent {
  order_id: string;
  order_ref: string;
  phone_number: string;
  email?: string;
  customer_name?: string;
  redeem_code: string;
  expires_at: string;
  max_redemptions: number;
  redeem_url?: string;
  tenant_id: string;
  timestamp: string;
}

