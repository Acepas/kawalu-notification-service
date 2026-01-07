import mongoose, { Schema } from 'mongoose';
import { ISession } from './session.types';

const sessionSchema = new Schema<ISession>(
  {
    phone_number: {
      type: String,
      required: true,
      index: true,
    },
    tenant_id: {
      type: String,
      required: true,
      index: true,
    },
    whatsapp: {
      room_id: {
        type: String,
        required: true,
      },
      valid_until: {
        type: Date,
        required: true,
      },
    },
  },
  {
    timestamps: {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    },
  }
);

// Compound index for phone + tenant lookup
sessionSchema.index({ phone_number: 1, tenant_id: 1 }, { unique: true });

// TTL index to auto-delete expired sessions (optional)
sessionSchema.index({ 'whatsapp.valid_until': 1 }, { expireAfterSeconds: 0 });

let sessionModel: mongoose.Model<ISession> | null = null;

export function getSessionModel(): mongoose.Model<ISession> {
  if (sessionModel) {
    return sessionModel;
  }

  sessionModel = mongoose.model<ISession>(
    'Session',
    sessionSchema,
    'notification_sessions'
  );

  return sessionModel;
}
