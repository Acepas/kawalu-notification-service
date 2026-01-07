import mongoose, { Connection } from 'mongoose';
import { getConfig } from '../config';
import { logger } from '../logging';

// Store connections by tenant ID
const tenantConnections = new Map<string, Connection>();

let isConnecting = false;

/**
 * Get MongoDB connection options
 */
function getConnectionOptions() {
  const config = getConfig();
  return {
    user: config.MONGODB_USER || undefined,
    pass: config.MONGODB_PASSWORD || undefined,
    retryWrites: true,
    w: 'majority' as const,
    maxPoolSize: 10,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };
}

/**
 * Connect to the default MongoDB instance
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  if (isConnecting) {
    // Wait for existing connection attempt
    while (isConnecting) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return mongoose;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  isConnecting = true;
  const config = getConfig();

  try {
    logger.info('database', `Connecting to MongoDB...`);

    mongoose.connection.on('connected', () => {
      logger.info('database', 'MongoDB connected');
    });

    mongoose.connection.on('error', (err) => {
      logger.error('database', 'MongoDB connection error', { error: err.message });
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('database', 'MongoDB disconnected');
    });

    await mongoose.connect(config.MONGODB_URI, getConnectionOptions());

    logger.info('database', 'MongoDB connection established');
    return mongoose;
  } catch (error) {
    logger.error('database', 'Failed to connect to MongoDB', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw error;
  } finally {
    isConnecting = false;
  }
}

/**
 * Get or create a connection for a specific tenant
 */
export function getTenantConnection(tenantId: string): Connection {
  const existingConnection = tenantConnections.get(tenantId);

  if (existingConnection && existingConnection.readyState === 1) {
    return existingConnection;
  }

  // Use the tenant ID as the database name
  const dbName = `marketplace_${tenantId}`;
  const connection = mongoose.connection.useDb(dbName, { useCache: true });

  tenantConnections.set(tenantId, connection);

  logger.debug('database', `Created connection for tenant: ${tenantId}`, {
    database: dbName,
  });

  return connection;
}

/**
 * Close all database connections
 */
export async function closeDatabaseConnections(): Promise<void> {
  logger.info('database', 'Closing all database connections...');

  // Close tenant connections
  for (const [tenantId, connection] of tenantConnections) {
    try {
      await connection.close();
      logger.debug('database', `Closed connection for tenant: ${tenantId}`);
    } catch (error) {
      logger.error('database', `Error closing connection for tenant: ${tenantId}`, {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  tenantConnections.clear();

  // Close main connection
  await mongoose.disconnect();
  logger.info('database', 'All database connections closed');
}

