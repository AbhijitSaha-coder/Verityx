import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { createAuthRouter } from './modules/auth/auth.routes.js';
import { createClaimsRouter } from './modules/claims/claims.routes.js';
import { createFeedbackRouter } from './modules/feedback/feedback.routes.js';
import { createHistoryRouter } from './modules/history/history.routes.js';
import { createReviewsRouter } from './modules/reviews/reviews.routes.js';

export function createApp({
  authService = null,
  historyRepo = null,
  claimsService = null,
  feedbackRepo = null,
  reviewsService = null,
} = {}) {
  const app = express();

  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'verityx-backend' });
  });

  if (authService) {
    app.use('/api/auth', createAuthRouter(authService));
  }

  if (authService && historyRepo) {
    app.use('/api/history', createHistoryRouter({ authService, historyRepo }));
  }

  if (authService && claimsService) {
    app.use('/api/claims', createClaimsRouter({ authService, claimsService }));
  }

  if (authService && feedbackRepo) {
    app.use('/api/claims', createFeedbackRouter({ authService, feedbackRepo }));
  }

  if (authService && reviewsService) {
    app.use(
      '/api/reviews',
      createReviewsRouter({ authService, reviewsService })
    );
  }

  if (authService && feedbackRepo) {
    app.use('/api/claims', createFeedbackRouter({ authService, feedbackRepo }));
  }

  if (authService && reviewsService) {
    app.use(
      '/api/reviews',
      createReviewsRouter({ authService, reviewsService })
    );
  }

  app.use((err, _req, res, _next) => {
    console.error('Unhandled server error:', err?.message || err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
