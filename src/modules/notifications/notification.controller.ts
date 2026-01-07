import { Context } from 'hono';
import { NotificationService } from './notification.service';
import { getTenantFromContext } from '../../tenant';
import {
  SendEmailInput,
  SendWhatsAppInput,
  SendNotificationInput,
  BulkNotificationInput,
} from './notification.validation';
import {
  successResponse,
  errorResponse,
  ERROR_CODES,
} from '../../middleware/error.middleware';

/**
 * Send email notification
 */
export async function sendEmail(c: Context) {
  const tenantId = getTenantFromContext(c);
  const input = c.req.valid('json' as never) as SendEmailInput;

  const service = new NotificationService(tenantId);
  const result = await service.sendEmail(input);

  if (!result.success) {
    return c.json(
      errorResponse(
        ERROR_CODES.PROVIDER_ERROR,
        result.error || 'Failed to send email',
        result
      ),
      500
    );
  }

  return c.json(successResponse(result, 'Email sent'));
}

/**
 * Send WhatsApp notification
 */
export async function sendWhatsApp(c: Context) {
  const tenantId = getTenantFromContext(c);
  const input = c.req.valid('json' as never) as SendWhatsAppInput;

  const service = new NotificationService(tenantId);
  const result = await service.sendWhatsApp(input);

  if (!result.success) {
    return c.json(
      errorResponse(
        ERROR_CODES.PROVIDER_ERROR,
        result.error || 'Failed to send WhatsApp',
        result
      ),
      500
    );
  }

  return c.json(successResponse(result, 'WhatsApp sent'));
}

/**
 * Send notification with template
 */
export async function sendNotification(c: Context) {
  const tenantId = getTenantFromContext(c);
  const input = c.req.valid('json' as never) as SendNotificationInput;

  const service = new NotificationService(tenantId);
  const result = await service.sendWithTemplate(input);

  if (!result.success) {
    return c.json(
      errorResponse(
        ERROR_CODES.PROVIDER_ERROR,
        result.error || 'Failed to send notification',
        result
      ),
      500
    );
  }

  return c.json(successResponse(result, 'Notification sent'));
}

/**
 * Send bulk notifications
 */
export async function sendBulkNotification(c: Context) {
  const tenantId = getTenantFromContext(c);
  const input = c.req.valid('json' as never) as BulkNotificationInput;

  const service = new NotificationService(tenantId);
  const results = await Promise.all(
    input.recipients.map((recipient) =>
      service.sendWithTemplate({
        channel: input.channel,
        type: input.type,
        recipient,
        subject: input.subject,
        content: input.content,
        template_id: input.template_id,
        template_data: input.template_data,
        metadata: input.metadata,
      })
    )
  );

  const successful = results.filter((r) => r.success).length;
  const failed = results.filter((r) => !r.success).length;
  const summary = { total: results.length, successful, failed };

  if (failed > 0) {
    return c.json(
      errorResponse(
        ERROR_CODES.SEND_FAILED,
        `Failed ${failed}/${results.length} notifications`,
        { results, summary }
      ),
      failed === results.length ? 500 : 207 // 207 Multi-Status for partial success
    );
  }

  return c.json(
    successResponse(
      { results, summary },
      `Sent ${successful}/${results.length} notifications`
    )
  );
}

/**
 * Get notification statistics
 */
export async function getStatistics(c: Context) {
  const tenantId = getTenantFromContext(c);

  const service = new NotificationService(tenantId);
  const stats = await service.getStatistics();

  return c.json(successResponse(stats));
}

/**
 * Get notification by ID
 */
export async function getNotificationById(c: Context) {
  const tenantId = getTenantFromContext(c);
  const { id } = c.req.param();

  const service = new NotificationService(tenantId);
  const notification = await service.getNotificationById(id);

  if (!notification) {
    return c.json(
      errorResponse(ERROR_CODES.NOT_FOUND, 'Notification not found'),
      404
    );
  }

  return c.json(successResponse(notification));
}

/**
 * Get notifications by recipient
 */
export async function getNotificationsByRecipient(c: Context) {
  const tenantId = getTenantFromContext(c);
  const recipient = c.req.query('recipient');
  const limit = parseInt(c.req.query('limit') || '50');

  if (!recipient) {
    return c.json(
      errorResponse(ERROR_CODES.VALIDATION_REQUIRED, 'Recipient is required'),
      400
    );
  }

  const service = new NotificationService(tenantId);
  const notifications = await service.getNotificationsByRecipient(
    recipient,
    limit
  );

  return c.json(successResponse(notifications));
}
