import { z } from 'zod/v4';

export const initSessionSchema = z.object({
  phone_number: z
    .string()
    .regex(/^(\+62|62|0)8[1-9][0-9]{7,10}$/, 'Invalid Indonesian phone number'),
  room_id: z.string().min(1, 'Room ID is required'),
  valid_until: z.string().datetime().optional(), // If not provided, use default expiry
});

// Qontak webhook payload schema
export const qontakWebhookSchema = z.object({
  type: z.string(),
  data: z.object({
    room: z.object({
      id: z.string(),
      name: z.string(),
    }),
    contact: z.object({
      phone_number: z.string().optional(),
      name: z.string().optional(),
    }).optional(),
    message: z.object({
      id: z.string(),
      type: z.string(),
      text: z.string().optional(),
    }).optional(),
  }),
});

export type InitSessionInput = z.infer<typeof initSessionSchema>;
export type QontakWebhookPayload = z.infer<typeof qontakWebhookSchema>;

