import { Context, Next } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { TENANT_HEADER, TENANT_CONTEXT_KEY } from './tenant.constants';
import { TenantContextStorage } from './tenant.context';

/**
 * Tenant middleware for Hono
 * Validates x-tenant-id header and sets up tenant context
 */
export async function tenantMiddleware(c: Context, next: Next): Promise<void> {
  const tenantId = c.req.header(TENANT_HEADER);

  if (!tenantId) {
    throw new HTTPException(400, {
      message: `Missing required header: ${TENANT_HEADER}`,
    });
  }

  if (typeof tenantId !== 'string' || tenantId.trim().length === 0) {
    throw new HTTPException(400, {
      message: `Invalid ${TENANT_HEADER} header value`,
    });
  }

  const trimmedTenantId = tenantId.trim();

  // Store tenant ID in Hono context for easy access
  c.set(TENANT_CONTEXT_KEY, trimmedTenantId);

  // Run the rest of the request within the tenant context using AsyncLocalStorage
  await TenantContextStorage.runAsync({ tenant_id: trimmedTenantId }, async () => {
    await next();
  });
}

/**
 * Helper to get tenant ID from Hono context
 */
export function getTenantFromContext(c: Context): string {
  const tenantId = c.get(TENANT_CONTEXT_KEY);
  if (!tenantId) {
    throw new HTTPException(500, {
      message: 'Tenant context not available',
    });
  }
  return tenantId;
}

