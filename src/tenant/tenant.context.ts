import { AsyncLocalStorage } from 'async_hooks';

export interface TenantContext {
  tenant_id: string;
}

// AsyncLocalStorage provides request-scoped storage
const tenantStorage = new AsyncLocalStorage<TenantContext>();

export const TenantContextStorage = {
  /**
   * Run a function within a tenant context
   */
  run<T>(context: TenantContext, fn: () => T): T {
    return tenantStorage.run(context, fn);
  },

  /**
   * Run an async function within a tenant context
   */
  runAsync<T>(context: TenantContext, fn: () => Promise<T>): Promise<T> {
    return tenantStorage.run(context, fn);
  },

  /**
   * Get the current tenant context
   */
  getContext(): TenantContext | undefined {
    return tenantStorage.getStore();
  },

  /**
   * Get the current tenant ID
   * @throws Error if no tenant context is set
   */
  getTenantId(): string {
    const context = tenantStorage.getStore();
    if (!context) {
      throw new Error('Tenant context not initialized');
    }
    return context.tenant_id;
  },

  /**
   * Get the current tenant ID or undefined if not set
   */
  getTenantIdOrUndefined(): string | undefined {
    return tenantStorage.getStore()?.tenant_id;
  },
};

