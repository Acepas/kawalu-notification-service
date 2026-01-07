import { getSessionModel } from './session.model';
import { ISession, CreateSessionDTO } from './session.types';

export class SessionRepository {
  constructor(private tenantId: string) {}

  private get model() {
    return getSessionModel();
  }

  async createOrUpdate(data: CreateSessionDTO): Promise<ISession> {
    return this.model.findOneAndUpdate(
      {
        phone_number: data.phone_number,
        tenant_id: this.tenantId,
      },
      {
        phone_number: data.phone_number,
        tenant_id: this.tenantId,
        whatsapp: {
          room_id: data.room_id,
          valid_until: data.valid_until,
        },
      },
      {
        upsert: true,
        new: true,
      }
    );
  }

  async findByPhoneNumber(phoneNumber: string): Promise<ISession | null> {
    return this.model.findOne({
      phone_number: phoneNumber,
      tenant_id: this.tenantId,
    });
  }

  async findValidSession(phoneNumber: string): Promise<ISession | null> {
    return this.model.findOne({
      phone_number: phoneNumber,
      tenant_id: this.tenantId,
      'whatsapp.valid_until': { $gt: new Date() },
    });
  }

  async deleteByPhoneNumber(phoneNumber: string): Promise<boolean> {
    const result = await this.model.deleteOne({
      phone_number: phoneNumber,
      tenant_id: this.tenantId,
    });
    return result.deletedCount > 0;
  }

  async deleteExpired(): Promise<number> {
    const result = await this.model.deleteMany({
      tenant_id: this.tenantId,
      'whatsapp.valid_until': { $lt: new Date() },
    });
    return result.deletedCount;
  }
}
