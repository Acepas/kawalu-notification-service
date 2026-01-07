import { z } from 'zod/v4';
import { NotificationChannel, NotificationType } from './notification.types';

export const sendEmailSchema = z.object({
  to: z.string().email('Invalid email address'),
  subject: z.string().min(1, 'Subject is required'),
  body: z.string().min(1, 'Body is required'),
  html: z.string().optional(),
  template_id: z.string().optional(),
  template_data: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const sendWhatsAppSchema = z.object({
  to: z
    .string()
    .regex(/^(\+62|62|0)8[1-9][0-9]{7,10}$/, 'Invalid Indonesian phone number'),
  message: z.string().min(1, 'Message is required'),
  template_id: z.string().optional(),
  template_data: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const sendNotificationSchema = z.object({
  channel: z.nativeEnum(NotificationChannel),
  type: z.nativeEnum(NotificationType),
  recipient: z.string().min(1, 'Recipient is required'),
  subject: z.string().optional(),
  content: z.string().optional(),
  template_id: z.string().optional(),
  template_data: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const bulkNotificationSchema = z.object({
  channel: z.nativeEnum(NotificationChannel),
  type: z.nativeEnum(NotificationType),
  recipients: z
    .array(z.string().min(1))
    .min(1, 'At least one recipient required'),
  subject: z.string().optional(),
  content: z.string().optional(),
  template_id: z.string().optional(),
  template_data: z.record(z.string(), z.unknown()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type SendEmailInput = z.infer<typeof sendEmailSchema>;
export type SendWhatsAppInput = z.infer<typeof sendWhatsAppSchema>;
export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;
export type BulkNotificationInput = z.infer<typeof bulkNotificationSchema>;
