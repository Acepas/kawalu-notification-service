import { Kafka, Producer, Consumer, EachMessagePayload, logLevel } from 'kafkajs';
import { getConfig } from '../config';
import { logger } from '../logging';

export const KAFKA_TOPICS = {
  // Notification topics
  SEND_NOTIFICATION: 'notification.send',
  NOTIFICATION_SENT: 'notification.sent',

  // Events to listen for
  ORDER_CREATED: 'order.created',
  PAYMENT_COMPLETED: 'payment.completed',
  REDEEM_CODE_GENERATED: 'marketplace.redeem.generated',
} as const;

export type KafkaTopic = (typeof KAFKA_TOPICS)[keyof typeof KAFKA_TOPICS];

export interface KafkaMessage<T = unknown> {
  key?: string;
  value: T;
  headers?: Record<string, string>;
}

class KafkaClient {
  private kafka: Kafka | null = null;
  private producer: Producer | null = null;
  private consumer: Consumer | null = null;
  private handlers: Map<string, (payload: EachMessagePayload) => Promise<void>> = new Map();

  initialize(): void {
    const config = getConfig();
    const brokers = config.KAFKA_BROKERS.split(',');

    this.kafka = new Kafka({
      clientId: config.KAFKA_CLIENT_ID,
      brokers,
      logLevel: logLevel.WARN,
      retry: {
        initialRetryTime: 300,
        retries: 10,
      },
    });

    logger.info('kafka', 'Kafka client initialized', { brokers });
  }

  async connectProducer(): Promise<void> {
    if (!this.kafka) throw new Error('Kafka not initialized');

    this.producer = this.kafka.producer();
    await this.producer.connect();
    logger.info('kafka', 'Kafka producer connected');
  }

  async connectConsumer(): Promise<void> {
    if (!this.kafka) throw new Error('Kafka not initialized');

    const config = getConfig();
    this.consumer = this.kafka.consumer({ groupId: config.KAFKA_GROUP_ID });
    await this.consumer.connect();
    logger.info('kafka', 'Kafka consumer connected');
  }

  async publish<T>(topic: KafkaTopic, message: KafkaMessage<T>): Promise<void> {
    if (!this.producer) throw new Error('Producer not connected');

    await this.producer.send({
      topic,
      messages: [
        {
          key: message.key,
          value: JSON.stringify(message.value),
          headers: message.headers,
        },
      ],
    });

    logger.debug('kafka', `Message published to ${topic}`, { key: message.key });
  }

  async subscribe<T>(
    topics: KafkaTopic[],
    handler: (payload: { message: { value: T | null }; topic: string }) => Promise<void>
  ): Promise<void> {
    if (!this.consumer) throw new Error('Consumer not connected');

    for (const topic of topics) {
      await this.consumer.subscribe({ topic, fromBeginning: false });

      this.handlers.set(topic, async (payload) => {
        const value = payload.message.value
          ? (JSON.parse(payload.message.value.toString()) as T)
          : null;
        await handler({ message: { value }, topic: payload.topic });
      });

      logger.info('kafka', `Subscribed to topic: ${topic}`);
    }
  }

  async startConsuming(): Promise<void> {
    if (!this.consumer) throw new Error('Consumer not connected');

    await this.consumer.run({
      eachMessage: async (payload) => {
        const handler = this.handlers.get(payload.topic);
        if (handler) {
          try {
            await handler(payload);
          } catch (error) {
            logger.error('kafka', `Error processing message from ${payload.topic}`, {
              error: error instanceof Error ? error.message : 'Unknown error',
            });
          }
        }
      },
    });

    logger.info('kafka', 'Kafka consumer started');
  }

  async disconnect(): Promise<void> {
    if (this.producer) {
      await this.producer.disconnect();
      logger.info('kafka', 'Kafka producer disconnected');
    }
    if (this.consumer) {
      await this.consumer.disconnect();
      logger.info('kafka', 'Kafka consumer disconnected');
    }
  }
}

export const kafkaClient = new KafkaClient();

