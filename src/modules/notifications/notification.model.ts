import mongoose, { Schema, Model } from 'mongoose';
import {
  INotificationLog,
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from './notification.types';

const notificationLogSchema = new Schema<INotificationLog>(
  {
    channel: {
      type: String,
      enum: Object.values(NotificationChannel),
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      required: true,
      index: true,
    },
    recipient: {
      type: String,
      required: true,
      index: true,
    },
    subject: {
      type: String,
    },
    content: {
      type: String,
      required: true,
    },
    template_id: {
      type: String,
    },
    template_data: {
      type: Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: Object.values(NotificationStatus),
      default: NotificationStatus.PENDING,
      index: true,
    },
    provider: {
      type: String,
      required: true,
    },
    provider_response: {
      type: String,
    },
    error_message: {
      type: String,
    },
    retry_count: {
      type: Number,
      default: 0,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
    tenant_id: {
      type: String,
      required: true,
      index: true,
    },
    sent_at: {
      type: Date,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

// Compound indexes
notificationLogSchema.index({ tenant_id: 1, created_at: -1 });
notificationLogSchema.index({ tenant_id: 1, recipient: 1, type: 1 });

const modelCache = new Map<string, Model<INotificationLog>>();

export function getNotificationLogModel(
  tenantId: string
): Model<INotificationLog> {
  const collectionName = `${tenantId}_notification_logs`;

  if (modelCache.has(collectionName)) {
    return modelCache.get(collectionName)!;
  }

  const model = mongoose.model<INotificationLog>(
    collectionName,
    notificationLogSchema,
    collectionName
  );

  modelCache.set(collectionName, model);
  return model;
}
