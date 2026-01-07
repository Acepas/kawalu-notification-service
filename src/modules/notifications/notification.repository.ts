import { getNotificationLogModel } from './notification.model';
import {
  INotificationLog,
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from './notification.types';

type NotificationFilter = {
  channel?: NotificationChannel;
  type?: NotificationType;
  recipient?: string;
  status?: NotificationStatus;
  tenant_id?: string;
};

export class NotificationRepository {
  constructor(private tenantId: string) {}

  private get model() {
    return getNotificationLogModel(this.tenantId);
  }

  async create(data: Partial<INotificationLog>): Promise<INotificationLog> {
    const log = new this.model({
      ...data,
      tenant_id: this.tenantId,
    });
    return log.save();
  }

  async findById(id: string): Promise<INotificationLog | null> {
    return this.model.findById(id).exec();
  }

  async updateById(
    id: string,
    data: Partial<INotificationLog>
  ): Promise<INotificationLog | null> {
    return this.model.findByIdAndUpdate(id, data, { new: true }).exec();
  }

  async findByRecipient(
    recipient: string,
    limit: number = 50
  ): Promise<INotificationLog[]> {
    return this.model
      .find({ recipient })
      .sort({ created_at: -1 })
      .limit(limit)
      .exec();
  }

  async findPending(limit: number = 100): Promise<INotificationLog[]> {
    return this.model
      .find({ status: NotificationStatus.PENDING })
      .sort({ created_at: 1 })
      .limit(limit)
      .exec();
  }

  async findFailed(limit: number = 100): Promise<INotificationLog[]> {
    return this.model
      .find({
        status: NotificationStatus.FAILED,
        retry_count: { $lt: 3 },
      })
      .sort({ created_at: 1 })
      .limit(limit)
      .exec();
  }

  async markAsSent(
    id: string,
    provider_response?: string
  ): Promise<INotificationLog | null> {
    return this.model
      .findByIdAndUpdate(
        id,
        {
          status: NotificationStatus.SENT,
          sent_at: new Date(),
          provider_response,
        },
        { new: true }
      )
      .exec();
  }

  async markAsFailed(
    id: string,
    error_message: string
  ): Promise<INotificationLog | null> {
    return this.model
      .findByIdAndUpdate(
        id,
        {
          status: NotificationStatus.FAILED,
          error_message,
          $inc: { retry_count: 1 },
        },
        { new: true }
      )
      .exec();
  }

  async countByStatus(filters: NotificationFilter = {}): Promise<{
    pending: number;
    sent: number;
    failed: number;
    delivered: number;
  }> {
    const [pending, sent, failed, delivered] = await Promise.all([
      this.model.countDocuments({
        ...filters,
        status: NotificationStatus.PENDING,
      }),
      this.model.countDocuments({
        ...filters,
        status: NotificationStatus.SENT,
      }),
      this.model.countDocuments({
        ...filters,
        status: NotificationStatus.FAILED,
      }),
      this.model.countDocuments({
        ...filters,
        status: NotificationStatus.DELIVERED,
      }),
    ]);

    return { pending, sent, failed, delivered };
  }
}
