import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';

export function createApp({ authService = null } = {}) {
  const app = express();

  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'verityx-backend' });
  });

  if (authService) {
    app.use('/api/auth', createAuthRouter(authService));
  }

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err?.message || err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
