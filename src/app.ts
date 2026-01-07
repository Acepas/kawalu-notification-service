import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { getConfig } from './config';
import { httpLoggingMiddleware, lightLoggingMiddleware } from './logging';
import { tenantMiddleware } from './tenant';
import { errorHandler } from './middleware';
import { notificationRoutes } from './modules/notifications';
import { sessionRoutes, handleQontakWebhook } from './modules/sessions';
import { templateService } from './modules/templates';

export function createApp(): Hono {
  const app = new Hono();
  const config = getConfig();

  // Global middleware
  app.use('*', cors());

  // Health check endpoint (no tenant required)
  app.get('/health', lightLoggingMiddleware, (c) => {
    return c.json({
      status: 'healthy',
      service: config.APP_NAME,
      timestamp: new Date().toISOString(),
    });
  });

  // Ready check endpoint
  app.get('/ready', lightLoggingMiddleware, (c) => {
    return c.json({
      status: 'ready',
      service: config.APP_NAME,
    });
  });

  // Qontak webhook (no tenant middleware - gets tenant from header)
  app.post('/webhook/qontak', lightLoggingMiddleware, handleQontakWebhook);

  // API routes with tenant middleware
  const api = new Hono();
  api.use('*', httpLoggingMiddleware);
  api.use('*', tenantMiddleware);

  // Mount routes
  api.route('/notifications', notificationRoutes);
  api.route('/sessions', sessionRoutes);

  // Templates endpoint (list available templates)
  api.get('/templates', (c) => {
    const templates = templateService.getAllTemplates();
    return c.json({
      success: true,
      data: templates.map((t) => ({
        id: t.id,
        name: t.name,
        channel: t.channel,
        type: t.type,
        variables: t.variables,
      })),
    });
  });

  // Mount API under prefix
  app.route(`/${config.API_PREFIX}`, api);

  // Global error handler
  app.onError(errorHandler);

  // 404 handler
  app.notFound((c) => {
    return c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `Route ${c.req.method} ${c.req.path} not found`,
        },
      },
      404
    );
  });

  return app;
}
