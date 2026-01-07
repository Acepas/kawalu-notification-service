import { Model, Schema, Document } from 'mongoose';
import { getTenantConnection } from './connection';

// Cache for tenant-specific models
const modelCache = new Map<string, Map<string, Model<Document>>>();

/**
 * Get or create a model for a specific tenant
 */
export function getTenantModel<T extends Document>(
  tenantId: string,
  modelName: string,
  schema: Schema
): Model<T> {
  // Get or create tenant's model cache
  let tenantCache = modelCache.get(tenantId);
  if (!tenantCache) {
    tenantCache = new Map();
    modelCache.set(tenantId, tenantCache);
  }

  // Check if model exists in cache
  const cachedModel = tenantCache.get(modelName);
  if (cachedModel) {
    return cachedModel as Model<T>;
  }

  // Get tenant connection and create model
  const connection = getTenantConnection(tenantId);
  const model = connection.model<T>(modelName, schema);

  // Cache the model
  tenantCache.set(modelName, model as Model<Document>);

  return model;
}

/**
 * Clear model cache for a tenant
 */
export function clearTenantModelCache(tenantId: string): void {
  modelCache.delete(tenantId);
}

/**
 * Clear all model caches
 */
export function clearAllModelCache(): void {
  modelCache.clear();
}

