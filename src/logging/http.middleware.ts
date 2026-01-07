/**
 * HTTP request/response logging middleware for Hono
 */

import { Context, Next } from 'hono';
import { logger } from './logger';
import { sanitizeHeaders } from './sanitizer';
import { TENANT_HEADER } from '../tenant';

// Generate a simple request ID
function generateRequestId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Extract headers as plain object
function getHeaders(c: Context): Record<string, string> {
  const headers: Record<string, string> = {};
  c.req.raw.headers.forEach((value, key) => {
    headers[key] = value;
  });
  return headers;
}

/**
 * HTTP logging middleware
 * Logs incoming requests and outgoing responses with timing
 */
export async function httpLoggingMiddleware(c: Context, next: Next) {
  const startTime = Date.now();
  const requestId = generateRequestId();
  const tenantId = c.req.header(TENANT_HEADER);

  // Store request ID in context for use in other parts of the app
  c.set('requestId', requestId);

  const method = c.req.method;
  const path = c.req.path;
  const query = c.req.query();

  // Get request headers (sanitized)
  const headers = sanitizeHeaders(getHeaders(c));

  // Log request body for POST/PUT/PATCH
  let requestBody: unknown = undefined;
  const shouldLogBody =
    ['POST', 'PUT', 'PATCH'].includes(method) &&
    (path.includes('/orders') || path.includes('/redeem'));

  if (shouldLogBody) {
    try {
      const clonedRequest = c.req.raw.clone();
      const contentType = c.req.header('content-type') || '';

      if (contentType.includes('application/json')) {
        requestBody = await clonedRequest.json();
      }
    } catch {
      // Ignore body parsing errors
    }
  }

  // Log incoming request
  logger.info(
    'http-request',
    `→ ${method} ${path}`,
    {
      method,
      path,
      query: Object.keys(query).length > 0 ? query : undefined,
      headers,
      body: requestBody,
    },
    { request_id: requestId, tenant_id: tenantId }
  );

  // Execute the route handler
  await next();

  // Calculate response time
  const duration = Date.now() - startTime;
  const status = c.res.status;

  // Determine log level based on status code
  const logMethod =
    status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';

  // Log outgoing response
  logger[logMethod](
    'http-response',
    `← ${method} ${path} ${status}`,
    {
      method,
      path,
      status,
      duration: `${duration}ms`,
    },
    { request_id: requestId, tenant_id: tenantId, duration }
  );
}

/**
 * Lightweight logging middleware for health check and other low-traffic endpoints
 */
export async function lightLoggingMiddleware(c: Context, next: Next) {
  const startTime = Date.now();
  const method = c.req.method;
  const path = c.req.path;

  await next();

  const duration = Date.now() - startTime;
  const status = c.res.status;

  logger.debug('http-request', `${method} ${path} ${status} (${duration}ms)`);
}

