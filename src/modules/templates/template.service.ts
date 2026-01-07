import { TEMPLATES, NotificationTemplate } from './template.types';
import { NotificationChannel, NotificationType } from '../notifications/notification.types';

class TemplateService {
  /**
   * Get template by ID
   */
  getTemplateById(templateId: string): NotificationTemplate | null {
    return TEMPLATES[templateId] || null;
  }

  /**
   * Get template by channel and type
   */
  getTemplateByType(
    channel: NotificationChannel,
    type: NotificationType
  ): NotificationTemplate | null {
    const templateId = `${type}_${channel}`;
    return this.getTemplateById(templateId);
  }

  /**
   * Render template with data
   */
  renderTemplate(template: NotificationTemplate, data: Record<string, unknown>): {
    subject?: string;
    body: string;
  } {
    let body = template.body;
    let subject = template.subject;

    // Replace all variables in template
    for (const variable of template.variables) {
      const value = data[variable] ?? '';
      const regex = new RegExp(`{{${variable}}}`, 'g');
      body = body.replace(regex, String(value));
      if (subject) {
        subject = subject.replace(regex, String(value));
      }
    }

    return { subject, body };
  }

  /**
   * Render template by ID with data
   */
  renderTemplateById(
    templateId: string,
    data: Record<string, unknown>
  ): { subject?: string; body: string } | null {
    const template = this.getTemplateById(templateId);
    if (!template) return null;
    return this.renderTemplate(template, data);
  }

  /**
   * Get all templates
   */
  getAllTemplates(): NotificationTemplate[] {
    return Object.values(TEMPLATES);
  }

  /**
   * Get templates by channel
   */
  getTemplatesByChannel(channel: NotificationChannel): NotificationTemplate[] {
    return Object.values(TEMPLATES).filter((t) => t.channel === channel);
  }

  /**
   * Validate template data has required variables
   */
  validateTemplateData(
    template: NotificationTemplate,
    data: Record<string, unknown>
  ): { valid: boolean; missing: string[] } {
    const missing: string[] = [];

    for (const variable of template.variables) {
      if (data[variable] === undefined || data[variable] === null) {
        missing.push(variable);
      }
    }

    return {
      valid: missing.length === 0,
      missing,
    };
  }
}

export const templateService = new TemplateService();

