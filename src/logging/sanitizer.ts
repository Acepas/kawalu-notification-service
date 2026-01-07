/**
 * Sanitizer utility for masking sensitive data in logs
 */

// Fields that should be completely masked
const SENSITIVE_FIELDS = [
  'key',
  'apiKey',
  'api_key',
  'secret',
  'password',
  'token',
  'authorization',
  'signature',
  'redeem_code',
  'redeemCode',
];

// Fields that should be partially masked (show first/last few chars)
const PARTIAL_MASK_FIELDS = [
  'email',
  'phoneNumber',
  'phone_number',
  'contextUserId',
  'context_user_id',
];

// Headers to exclude from logging
const EXCLUDED_HEADERS = ['authorization', 'cookie', 'set-cookie', 'x-api-key'];

/**
 * Mask a string value (show first 2 and last 2 characters)
 */
function partialMask(value: string): string {
  if (!value || value.length <= 4) {
    return '****';
  }
  return `${value.slice(0, 2)}${'*'.repeat(
    Math.min(value.length - 4, 6)
  )}${value.slice(-2)}`;
}

/**
 * Fully mask a value
 */
function fullMask(value: unknown): string {
  if (typeof value === 'string') {
    return '*'.repeat(Math.min(value.length, 8));
  }
  return '********';
}

/**
 * Recursively sanitize an object by masking sensitive fields
 */
export function sanitizeObject(obj: unknown, depth = 0): unknown {
  if (depth > 10) {
    return '[MAX_DEPTH_EXCEEDED]';
  }

  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item, depth + 1));
  }

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase();

    if (SENSITIVE_FIELDS.some((f) => lowerKey.includes(f.toLowerCase()))) {
      sanitized[key] = fullMask(value);
    } else if (
      PARTIAL_MASK_FIELDS.some((f) => lowerKey.includes(f.toLowerCase()))
    ) {
      sanitized[key] =
        typeof value === 'string' ? partialMask(value) : fullMask(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value, depth + 1);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Sanitize headers object
 */
export function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>
): Record<string, string | string[] | undefined> {
  const sanitized: Record<string, string | string[] | undefined> = {};

  for (const [key, value] of Object.entries(headers)) {
    const lowerKey = key.toLowerCase();

    if (EXCLUDED_HEADERS.includes(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else if (
      SENSITIVE_FIELDS.some((f) => lowerKey.includes(f.toLowerCase()))
    ) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Truncate large strings for logging
 */
export function truncateString(str: string, maxLength = 1000): string {
  if (str.length <= maxLength) {
    return str;
  }
  return `${str.slice(0, maxLength)}... [TRUNCATED ${
    str.length - maxLength
  } chars]`;
}
