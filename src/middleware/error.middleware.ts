import { Context } from 'hono';
import { logger } from '../logging';

/**
 * Standardized error codes as per rules.md
 */
export const ERROR_CODES = {
  // Auth
  AUTH_TOKEN_MISSING: 'AUTH_TOKEN_MISSING',
  AUTH_TOKEN_INVALID: 'AUTH_TOKEN_INVALID',
  AUTH_TOKEN_EXPIRED: 'AUTH_TOKEN_EXPIRED',
  AUTH_UNAUTHORIZED: 'AUTH_UNAUTHORIZED',
  AUTH_FORBIDDEN: 'AUTH_FORBIDDEN',
  AUTH_TENANT_MISMATCH: 'AUTH_TENANT_MISMATCH',

  // Validation
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  VALIDATION_REQUIRED: 'VALIDATION_REQUIRED',
  VALIDATION_FORMAT: 'VALIDATION_FORMAT',
  VALIDATION_TYPE: 'VALIDATION_TYPE',
  VALIDATION_RANGE: 'VALIDATION_RANGE',
  VALIDATION_LENGTH: 'VALIDATION_LENGTH',

  // Resource
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',
  GONE: 'GONE',

  // Provider/External
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  PROVIDER_TIMEOUT: 'PROVIDER_TIMEOUT',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  PROVIDER_CONFIG_MISSING: 'PROVIDER_CONFIG_MISSING',

  // Server
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',

  // Notification specific
  INVALID_CHANNEL: 'INVALID_CHANNEL',
  INVALID_TEMPLATE: 'INVALID_TEMPLATE',
  SEND_FAILED: 'SEND_FAILED',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  INVALID_RECIPIENT: 'INVALID_RECIPIENT',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

/**
 * Standard success response helper
 */
export function successResponse<T>(data: T, message?: string) {
  return { success: true as const, data, message };
}

/**
 * Standard error response helper
 */
export function errorResponse(
  code: ErrorCode,
  message: string,
  details?: unknown
) {
  return {
    success: false as const,
    error: { code, message, ...(details !== undefined && { details }) },
  };
}

export class AppError extends Error {
  constructor(
    public code: ErrorCode,
    public statusCode: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(err: Error, c: Context) {
  if (err instanceof AppError) {
    logger.warn('error-handler', err.message, {
      code: err.code,
      status: err.statusCode,
      details: err.details,
    });

    return c.json(
      errorResponse(err.code, err.message, err.details),
      err.statusCode as 400 | 401 | 403 | 404 | 500
    );
  }

  logger.error('error-handler', 'Unhandled error', {
    error: err.message,
    stack: err.stack,
  });

  return c.json(
    errorResponse(ERROR_CODES.INTERNAL_ERROR, 'An unexpected error occurred'),
    500
  );
}
