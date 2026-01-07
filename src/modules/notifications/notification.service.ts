import { NotificationRepository } from './notification.repository';
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
  SendEmailDTO,
  SendWhatsAppDTO,
  SendNotificationDTO,
  NotificationResult,
} from './notification.types';
import { getEmailProvider } from '../../providers/email';
import { getWhatsAppProvider } from '../../providers/whatsapp';
import { templateService } from '../templates';
import { logger } from '../../logging';

export class NotificationService {
  private repository: NotificationRepository;

  constructor(private tenantId: string) {
    this.repository = new NotificationRepository(tenantId);
  }

  /**
   * Send email notification
   */
  async sendEmail(dto: SendEmailDTO): Promise<NotificationResult> {
    const provider = getEmailProvider();

    // Create log entry
    const log = await this.repository.create({
      channel: NotificationChannel.EMAIL,
      type: NotificationType.CUSTOM,
      recipient: dto.to,
      subject: dto.subject,
      content: dto.body,
      template_id: dto.template_id,
      template_data: dto.template_data,
      status: NotificationStatus.PENDING,
      provider: provider.name,
      metadata: dto.metadata,
    });

    // Send email
    const result = await provider.send({
      to: dto.to,
      subject: dto.subject,
      text: dto.body,
      html: dto.html,
    });

    // Update log
    if (result.success) {
      await this.repository.markAsSent(log._id.toString(), result.response);
    } else {
      await this.repository.markAsFailed(
        log._id.toString(),
        result.error || 'Unknown error'
      );
    }

    return {
      success: result.success,
      notification_id: log._id.toString(),
      provider: result.provider,
      provider_response: result.response,
      error: result.error,
    };
  }

  /**
   * Send WhatsApp notification
   */
  async sendWhatsApp(dto: SendWhatsAppDTO): Promise<NotificationResult> {
    const provider = getWhatsAppProvider();

    // Create log entry
    const log = await this.repository.create({
      channel: NotificationChannel.WHATSAPP,
      type: NotificationType.CUSTOM,
      recipient: dto.to,
      content: dto.message,
      template_id: dto.template_id,
      template_data: dto.template_data,
      status: NotificationStatus.PENDING,
      provider: provider.name,
      metadata: dto.metadata,
    });

    // Send WhatsApp message
    const result = await provider.send({
      to: dto.to,
      message: dto.message,
    });

    // Update log
    if (result.success) {
      await this.repository.markAsSent(log._id.toString(), result.response);
    } else {
      await this.repository.markAsFailed(
        log._id.toString(),
        result.error || 'Unknown error'
      );
    }

    return {
      success: result.success,
      notification_id: log._id.toString(),
      provider: result.provider,
      provider_response: result.response,
      error: result.error,
    };
  }

  /**
   * Send notification using template
   */
  async sendWithTemplate(
    dto: SendNotificationDTO
  ): Promise<NotificationResult> {
    // Get template
    const template = dto.template_id
      ? templateService.getTemplateById(dto.template_id)
      : templateService.getTemplateByType(dto.channel, dto.type);

    if (!template && !dto.content) {
      return {
        success: false,
        provider: 'none',
        error: 'No template found and no content provided',
      };
    }

    // Render template if available
    let subject = dto.subject;
    let content = dto.content || '';

    if (template && dto.template_data) {
      const rendered = templateService.renderTemplate(
        template,
        dto.template_data
      );
      subject = rendered.subject || subject;
      content = rendered.body;
    }

    // Send based on channel
    if (dto.channel === NotificationChannel.EMAIL) {
      return this.sendEmail({
        to: dto.recipient,
        subject: subject || 'Notification',
        body: content,
        template_id: dto.template_id,
        template_data: dto.template_data,
        metadata: dto.metadata,
      });
    } else {
      return this.sendWhatsApp({
        to: dto.recipient,
        message: content,
        template_id: dto.template_id,
        template_data: dto.template_data,
        metadata: dto.metadata,
      });
    }
  }

  /**
   * Get notification statistics
   */
  async getStatistics() {
    return this.repository.countByStatus();
  }

  /**
   * Get notification by ID
   */
  async getNotificationById(id: string) {
    return this.repository.findById(id);
  }

  /**
   * Get notifications by recipient
   */
  async getNotificationsByRecipient(recipient: string, limit?: number) {
    return this.repository.findByRecipient(recipient, limit);
  }
}
