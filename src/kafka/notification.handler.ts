import { NotificationService } from '../modules/notifications/notification.service';
import {
  NotificationChannel,
  NotificationType,
} from '../modules/notifications/notification.types';
import {
  SendNotificationEvent,
  OrderCreatedEvent,
  PaymentCompletedEvent,
  RedeemCodeGeneratedEvent,
} from './events';
import { logger } from '../logging';

/**
 * Handle direct send notification events
 */
export async function handleSendNotification(event: SendNotificationEvent): Promise<void> {
  logger.info('notification-handler', 'Processing send notification event', {
    channel: event.channel,
    type: event.type,
    recipient: event.recipient,
  });

  const service = new NotificationService(event.tenant_id);

  await service.sendWithTemplate({
    channel: event.channel,
    type: event.type,
    recipient: event.recipient,
    subject: event.subject,
    content: event.content,
    template_id: event.template_id,
    template_data: event.template_data,
    metadata: event.metadata,
  });
}

/**
 * Handle order created event - send payment notification
 */
export async function handleOrderCreated(event: OrderCreatedEvent): Promise<void> {
  logger.info('notification-handler', 'Processing order created event', {
    order_ref: event.order_ref,
    service: event.service,
  });

  const service = new NotificationService(event.tenant_id);

  // Send WhatsApp notification
  if (event.phone_number) {
    await service.sendWithTemplate({
      channel: NotificationChannel.WHATSAPP,
      type: NotificationType.ORDER_CREATED,
      recipient: event.phone_number,
      template_id: 'ORDER_CREATED_WHATSAPP',
      template_data: {
        customer_name: event.customer_name || 'Pelanggan',
        order_ref: event.order_ref,
        amount: event.amount.toLocaleString('id-ID'),
        expiry_time: event.expiry_time,
        payment_url: event.payment_url,
      },
      metadata: { order_id: event.order_id, service: event.service },
    });
  }

  // Send email notification if available
  if (event.email) {
    await service.sendWithTemplate({
      channel: NotificationChannel.EMAIL,
      type: NotificationType.ORDER_CREATED,
      recipient: event.email,
      template_id: 'ORDER_CREATED_EMAIL',
      template_data: {
        customer_name: event.customer_name || 'Pelanggan',
        order_ref: event.order_ref,
        service_name: event.service,
        amount: event.amount.toLocaleString('id-ID'),
        expiry_time: event.expiry_time,
        payment_url: event.payment_url,
      },
      metadata: { order_id: event.order_id, service: event.service },
    });
  }
}

/**
 * Handle payment completed event
 */
export async function handlePaymentCompleted(event: PaymentCompletedEvent): Promise<void> {
  logger.info('notification-handler', 'Processing payment completed event', {
    order_ref: event.order_ref,
  });

  const service = new NotificationService(event.tenant_id);

  // Send WhatsApp notification
  if (event.phone_number) {
    await service.sendWithTemplate({
      channel: NotificationChannel.WHATSAPP,
      type: NotificationType.PAYMENT_SUCCESS,
      recipient: event.phone_number,
      template_id: 'PAYMENT_SUCCESS_WHATSAPP',
      template_data: {
        order_ref: event.order_ref,
        amount: event.amount.toLocaleString('id-ID'),
      },
      metadata: { order_id: event.order_id },
    });
  }

  // Send email if available
  if (event.email) {
    await service.sendWithTemplate({
      channel: NotificationChannel.EMAIL,
      type: NotificationType.PAYMENT_SUCCESS,
      recipient: event.email,
      template_id: 'PAYMENT_SUCCESS_EMAIL',
      template_data: {
        customer_name: event.customer_name || 'Pelanggan',
        order_ref: event.order_ref,
        payment_method: event.payment_method || 'Online Payment',
        amount: event.amount.toLocaleString('id-ID'),
        paid_at: event.paid_at,
      },
      metadata: { order_id: event.order_id },
    });
  }
}

/**
 * Handle redeem code generated event
 */
export async function handleRedeemCodeGenerated(event: RedeemCodeGeneratedEvent): Promise<void> {
  logger.info('notification-handler', 'Processing redeem code generated event', {
    order_ref: event.order_ref,
    redeem_code: event.redeem_code,
  });

  const service = new NotificationService(event.tenant_id);

  // Send WhatsApp notification
  if (event.phone_number) {
    await service.sendWithTemplate({
      channel: NotificationChannel.WHATSAPP,
      type: NotificationType.REDEEM_CODE_SENT,
      recipient: event.phone_number,
      template_id: 'REDEEM_CODE_WHATSAPP',
      template_data: {
        order_ref: event.order_ref,
        redeem_code: event.redeem_code,
        expires_at: event.expires_at,
        redeem_url: event.redeem_url,
      },
      metadata: { order_id: event.order_id },
    });
  }

  // Send email if available
  if (event.email) {
    await service.sendWithTemplate({
      channel: NotificationChannel.EMAIL,
      type: NotificationType.REDEEM_CODE_SENT,
      recipient: event.email,
      template_id: 'REDEEM_CODE_EMAIL',
      template_data: {
        customer_name: event.customer_name || 'Pelanggan',
        order_ref: event.order_ref,
        redeem_code: event.redeem_code,
        expires_at: event.expires_at,
        max_redemptions: event.max_redemptions,
        redeem_url: event.redeem_url,
      },
      metadata: { order_id: event.order_id },
    });
  }
}

