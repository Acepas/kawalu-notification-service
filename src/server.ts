import { loadConfig, getConfig } from './config';
import { logger } from './logging';
import { connectToDatabase, closeDatabaseConnections } from './database';
import {
  kafkaClient,
  KAFKA_TOPICS,
  handleSendNotification,
  handleOrderCreated,
  handlePaymentCompleted,
  handleRedeemCodeGenerated,
  SendNotificationEvent,
  OrderCreatedEvent,
  PaymentCompletedEvent,
  RedeemCodeGeneratedEvent,
} from './kafka';
import { createApp } from './app';

async function startServer() {
  // Load configuration
  loadConfig();
  const config = getConfig();

  // Initialize logger
  logger.initialize();
  logger.info('startup', `Starting ${config.APP_NAME}...`);

  try {
    // Connect to database
    await connectToDatabase();

    // Initialize Kafka
    await kafkaClient.initialize();
    await kafkaClient.connectProducer();
    await kafkaClient.connectConsumer();

    // Subscribe to notification topics
    await kafkaClient.subscribe<SendNotificationEvent>(
      [KAFKA_TOPICS.SEND_NOTIFICATION],
      async ({ message }) => {
        if (message.value) {
          await handleSendNotification(message.value);
        }
      }
    );

    // Subscribe to order created events
    await kafkaClient.subscribe<OrderCreatedEvent>(
      [KAFKA_TOPICS.ORDER_CREATED],
      async ({ message }) => {
        if (message.value) {
          await handleOrderCreated(message.value);
        }
      }
    );

    // Subscribe to payment completed events
    await kafkaClient.subscribe<PaymentCompletedEvent>(
      [KAFKA_TOPICS.PAYMENT_COMPLETED],
      async ({ message }) => {
        if (message.value) {
          await handlePaymentCompleted(message.value);
        }
      }
    );

    // Subscribe to redeem code generated events
    await kafkaClient.subscribe<RedeemCodeGeneratedEvent>(
      [KAFKA_TOPICS.REDEEM_CODE_GENERATED],
      async ({ message }) => {
        if (message.value) {
          await handleRedeemCodeGenerated(message.value);
        }
      }
    );

    // Start consuming messages
    await kafkaClient.startConsuming();

    // Create and start Hono app
    const app = createApp();

    const server = Bun.serve({
      port: config.PORT,
      fetch: app.fetch,
    });

    logger.info('startup', `${config.APP_NAME} started`, {
      port: config.PORT,
      env: config.NODE_ENV,
      apiPrefix: config.API_PREFIX,
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      logger.info('shutdown', `Received ${signal}, shutting down gracefully...`);

      try {
        await kafkaClient.disconnect();
        await closeDatabaseConnections();
        server.stop();
        logger.info('shutdown', 'Shutdown complete');
        process.exit(0);
      } catch (error) {
        logger.error('shutdown', 'Error during shutdown', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('startup', 'Failed to start server', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    process.exit(1);
  }
}

export { startServer };

