import { Document } from 'mongoose';

export interface ISession extends Document {
  phone_number: string;
  tenant_id: string;
  whatsapp: {
    room_id: string;
    valid_until: Date;
  };
  created_at: Date;
  updated_at: Date;
}

export interface CreateSessionDTO {
  phone_number: string;
  room_id: string;
  valid_until: Date;
}

export interface SessionResult {
  success: boolean;
  session?: ISession;
  error?: string;
}

