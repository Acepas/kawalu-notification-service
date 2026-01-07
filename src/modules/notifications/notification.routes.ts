import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  sendEmail,
  sendWhatsApp,
  sendNotification,
  sendBulkNotification,
  getStatistics,
  getNotificationById,
  getNotificationsByRecipient,
} from './notification.controller';
import {
  sendEmailSchema,
  sendWhatsAppSchema,
  sendNotificationSchema,
  bulkNotificationSchema,
} from './notification.validation';

const notificationRoutes = new Hono();

// POST /notifications/email - Send email
notificationRoutes.post('/email', zValidator('json', sendEmailSchema), sendEmail);

// POST /notifications/whatsapp - Send WhatsApp
notificationRoutes.post('/whatsapp', zValidator('json', sendWhatsAppSchema), sendWhatsApp);

// POST /notifications/send - Send notification with template
notificationRoutes.post('/send', zValidator('json', sendNotificationSchema), sendNotification);

// POST /notifications/bulk - Send bulk notifications
notificationRoutes.post('/bulk', zValidator('json', bulkNotificationSchema), sendBulkNotification);

// GET /notifications/statistics - Get statistics
notificationRoutes.get('/statistics', getStatistics);

// GET /notifications/history - Get notifications by recipient
notificationRoutes.get('/history', getNotificationsByRecipient);

// GET /notifications/:id - Get notification by ID
notificationRoutes.get('/:id', getNotificationById);

export { notificationRoutes };

