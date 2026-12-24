import { createApp } from './app.js';
import { env } from './config/env.js';
import { createPool } from './db/pool.js';
import { createAuthRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createClaimsRepository } from './modules/claims/claims.repository.js';
import { createClaimsService } from './modules/claims/claims.service.js';
import { createFeedbackRepository } from './modules/feedback/feedback.repository.js';
import { createHistoryRepository } from './modules/history/history.repository.js';
import { createReviewsRepository } from './modules/reviews/reviews.repository.js';
import { createReviewsService } from './modules/reviews/reviews.service.js';

let authService = null;
let historyRepo = null;
let claimsService = null;
let feedbackRepo = null;
let reviewsService = null;

if (env.databaseUrl) {
  const pool = createPool(env.databaseUrl);
  const authRepo = createAuthRepository(pool);
  authService = createAuthService({
    authRepo,
    sessionTtlHours: env.sessionTtlHours,
  });
  historyRepo = createHistoryRepository(pool);
  const claimsRepo = createClaimsRepository(pool);
  claimsService = createClaimsService({ claimsRepo });
  feedbackRepo = createFeedbackRepository(pool);
  const reviewsRepo = createReviewsRepository(pool);
  reviewsService = createReviewsService({ reviewsRepo });
} else {
  console.warn(
    'DATABASE_URL not set: starting backend with /api/health only (auth, claims, feedback, history & review routes disabled).'
  );
}

const app = createApp({
  authService,
  historyRepo,
  claimsService,
  feedbackRepo,
  reviewsService,
});

app.listen(env.port, () => {
  console.log(`Verityx backend listening on http://localhost:${env.port}`);
});
