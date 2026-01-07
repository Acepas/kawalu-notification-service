import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
  initSession,
  handleQontakWebhook,
  getSessionStatus,
  deleteSession,
} from './session.controller';
import { initSessionSchema } from './session.validation';

const sessionRoutes = new Hono();

// POST /sessions/init - Initialize a session
sessionRoutes.post('/init', zValidator('json', initSessionSchema), initSession);

// GET /sessions/status - Get session status by phone number
sessionRoutes.get('/status', getSessionStatus);

// DELETE /sessions - Delete session by phone number
sessionRoutes.delete('/', deleteSession);

export { sessionRoutes, handleQontakWebhook };

