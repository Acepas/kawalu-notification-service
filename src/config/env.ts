import { z } from 'zod/v4';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3015),
  APP_NAME: z.string().default('notification-service'),
  API_PREFIX: z.string().default('api/v1'),

  // Database
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_USER: z.string().optional(),
  MONGODB_PASSWORD: z.string().optional(),

  // Logging
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

  // Kafka
  KAFKA_BROKERS: z.string().default('localhost:9092'),
  KAFKA_CLIENT_ID: z.string().default('notification-service'),
  KAFKA_GROUP_ID: z.string().default('notification-consumer'),

  // Email Provider
  EMAIL_PROVIDER: z.enum(['smtp', 'resend']).default('smtp'),

  // SMTP
  SMTP_HOST: z.string().default('smtp.gmail.com'),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_SECURE: z.coerce.boolean().default(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM_EMAIL: z.string().default('noreply@example.com'),
  SMTP_FROM_NAME: z.string().default('Kawalu'),

  // Resend
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().default('noreply@example.com'),

  // WhatsApp Provider
  WHATSAPP_PROVIDER: z.enum(['fonnte', 'twilio', 'qontak']).default('qontak'),

  // Fonnte
  FONNTE_API_KEY: z.string().optional(),
  FONNTE_DEVICE_ID: z.string().optional(),

  // Twilio
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_WHATSAPP_FROM: z.string().optional(),

  // Qontak
  QONTAK_BASE_URL: z
    .string()
    .default('https://service-chat.qontak.com/api/open/v1'),
  QONTAK_AUTH_URL: z
    .string()
    .default('https://service-chat.qontak.com/oauth/token'),
  QONTAK_CLIENT_ID: z.string().optional(),
  QONTAK_CLIENT_SECRET: z.string().optional(),
  QONTAK_CHANNEL_ID: z.string().optional(),

  // Session (WhatsApp room session expiry in hours)
  SESSION_EXPIRY_HOURS: z.coerce.number().default(24),

  // Rate Limiting
  RATE_LIMIT_EMAIL_PER_MINUTE: z.coerce.number().default(60),
  RATE_LIMIT_WHATSAPP_PER_MINUTE: z.coerce.number().default(30),
});

export type EnvConfig = z.infer<typeof envSchema>;

let config: EnvConfig | null = null;

export function loadConfig(): EnvConfig {
  if (config) return config;

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('❌ Invalid environment variables:');
    console.error(result.error.format());
    process.exit(1);
  }

  config = result.data;
  console.log(`✅ Configuration loaded for ${config.APP_NAME}`);
  return config;
}

export function getConfig(): EnvConfig {
  if (!config) return loadConfig();
  return config;
}
