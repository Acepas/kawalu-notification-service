export { kafkaClient, KAFKA_TOPICS, type KafkaTopic, type KafkaMessage } from './kafka.client';
export * from './events';
export {
  handleSendNotification,
  handleOrderCreated,
  handlePaymentCompleted,
  handleRedeemCodeGenerated,
} from './notification.handler';

