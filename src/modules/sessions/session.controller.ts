import { Context } from 'hono';
import { SessionService } from './session.service';
import { getTenantFromContext } from '../../tenant';
import { getConfig } from '../../config';
import { InitSessionInput, QontakWebhookPayload } from './session.validation';
import { logger } from '../../logging';
import {
  successResponse,
  errorResponse,
  ERROR_CODES,
} from '../../middleware/error.middleware';

/**
 * Initialize or update a session
 */
export async function initSession(c: Context) {
  const tenantId = getTenantFromContext(c);
  const input = c.req.valid('json' as never) as InitSessionInput;
  const config = getConfig();

  // Calculate valid_until if not provided
  const validUntil = input.valid_until
    ? new Date(input.valid_until)
    : new Date(Date.now() + config.SESSION_EXPIRY_HOURS * 60 * 60 * 1000);

  const service = new SessionService(tenantId);
  const result = await service.initSession({
    phone_number: input.phone_number,
    room_id: input.room_id,
    valid_until: validUntil,
  });

  if (!result.success) {
    return c.json(
      errorResponse(
        ERROR_CODES.INTERNAL_ERROR,
        result.error || 'Session error'
      ),
      400
    );
  }

  return c.json(successResponse(result.session, 'Session initialized'));
}

/**
 * Handle Qontak webhook - auto-create session when user sends message
 */
export async function handleQontakWebhook(c: Context) {
  const tenantId = c.req.header('x-tenant-id') || 'default';
  const payload = (await c.req.json()) as QontakWebhookPayload;
  const config = getConfig();

  logger.info('qontak-webhook', 'Received webhook', {
    type: payload.type,
    room_id: payload.data?.room?.id,
  });

  // Only process incoming messages
  if (
    payload.type !== 'incoming_message' &&
    payload.type !== 'message:received'
  ) {
    return c.json(successResponse(null, 'Ignored'));
  }

  const roomId = payload.data?.room?.id;
  const phoneNumber = payload.data?.contact?.phone_number;

  if (!roomId || !phoneNumber) {
    logger.warn(
      'qontak-webhook',
      'Missing room_id or phone_number',
      payload.data
    );
    return c.json(
      errorResponse(ERROR_CODES.VALIDATION_REQUIRED, 'Missing required data'),
      400
    );
  }

  // Normalize phone number
  let normalizedPhone = phoneNumber.replace(/\D/g, '');
  if (normalizedPhone.startsWith('0')) {
    normalizedPhone = '62' + normalizedPhone.substring(1);
  } else if (!normalizedPhone.startsWith('62')) {
    normalizedPhone = '62' + normalizedPhone;
  }

  // Create/update session
  const validUntil = new Date(
    Date.now() + config.SESSION_EXPIRY_HOURS * 60 * 60 * 1000
  );

  const service = new SessionService(tenantId);
  await service.initSession({
    phone_number: normalizedPhone,
    room_id: roomId,
    valid_until: validUntil,
  });

  logger.info('qontak-webhook', 'Session created/updated', {
    phone_number: normalizedPhone,
    room_id: roomId,
    valid_until: validUntil,
  });

  return c.json(successResponse(null, 'Session updated'));
}

/**
 * Get session status for a phone number
 */
export async function getSessionStatus(c: Context) {
  const tenantId = getTenantFromContext(c);
  const phoneNumber = c.req.query('phone_number');

  if (!phoneNumber) {
    return c.json(
      errorResponse(
        ERROR_CODES.VALIDATION_REQUIRED,
        'phone_number is required'
      ),
      400
    );
  }

  const service = new SessionService(tenantId);
  const result = await service.getSession(phoneNumber);

  if (!result.success) {
    return c.json(
      errorResponse(ERROR_CODES.NOT_FOUND, result.error || 'Session not found'),
      404
    );
  }

  const isValid = result.session!.whatsapp.valid_until > new Date();

  return c.json(
    successResponse({
      phone_number: result.session!.phone_number,
      room_id: result.session!.whatsapp.room_id,
      valid_until: result.session!.whatsapp.valid_until,
      is_valid: isValid,
    })
  );
}

/**
 * Delete a session
 */
export async function deleteSession(c: Context) {
  const tenantId = getTenantFromContext(c);
  const phoneNumber = c.req.query('phone_number');

  if (!phoneNumber) {
    return c.json(
      errorResponse(
        ERROR_CODES.VALIDATION_REQUIRED,
        'phone_number is required'
      ),
      400
    );
  }

  const service = new SessionService(tenantId);
  const deleted = await service.deleteSession(phoneNumber);

  if (!deleted) {
    return c.json(
      errorResponse(ERROR_CODES.NOT_FOUND, 'Session not found'),
      404
    );
  }

  return c.json(successResponse(null, 'Session deleted'));
}
