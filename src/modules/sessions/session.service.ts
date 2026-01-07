import { SessionRepository } from './session.repository';
import { CreateSessionDTO, SessionResult } from './session.types';
import { logger } from '../../logging';

export class SessionService {
  private repository: SessionRepository;

  constructor(private tenantId: string) {
    this.repository = new SessionRepository(tenantId);
  }

  /**
   * Initialize or update a WhatsApp session
   */
  async initSession(dto: CreateSessionDTO): Promise<SessionResult> {
    try {
      const session = await this.repository.createOrUpdate(dto);
      
      logger.info('session', 'Session initialized', {
        phone_number: dto.phone_number,
        room_id: dto.room_id,
        valid_until: dto.valid_until,
      });

      return { success: true, session };
    } catch (error) {
      logger.error('session', 'Failed to init session', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to init session',
      };
    }
  }

  /**
   * Get valid session for a phone number
   */
  async getValidSession(phoneNumber: string): Promise<SessionResult> {
    const session = await this.repository.findValidSession(phoneNumber);

    if (!session) {
      return {
        success: false,
        error: 'No valid session found. User must initiate conversation first.',
      };
    }

    return { success: true, session };
  }

  /**
   * Check if a valid session exists
   */
  async hasValidSession(phoneNumber: string): Promise<boolean> {
    const session = await this.repository.findValidSession(phoneNumber);
    return session !== null;
  }

  /**
   * Get session by phone number (even if expired)
   */
  async getSession(phoneNumber: string): Promise<SessionResult> {
    const session = await this.repository.findByPhoneNumber(phoneNumber);

    if (!session) {
      return { success: false, error: 'Session not found' };
    }

    // Check if expired
    const isValid = session.whatsapp.valid_until > new Date();
    
    return {
      success: true,
      session,
      error: isValid ? undefined : 'Session expired',
    };
  }

  /**
   * Delete session
   */
  async deleteSession(phoneNumber: string): Promise<boolean> {
    return this.repository.deleteByPhoneNumber(phoneNumber);
  }

  /**
   * Cleanup expired sessions
   */
  async cleanupExpired(): Promise<number> {
    const count = await this.repository.deleteExpired();
    if (count > 0) {
      logger.info('session', `Cleaned up ${count} expired sessions`);
    }
    return count;
  }
}

