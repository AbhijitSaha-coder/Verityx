import { createApp } from './app.js';
import { env } from './config/env.js';
import { createPool } from './db/pool.js';
import { createAuthRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createClaimsRepository } from './modules/claims/claims.repository.js';
import { createClaimsService } from './modules/claims/claims.service.js';
import { createHistoryRepository } from './modules/history/history.repository.js';

let authService = null;
let historyRepo = null;
let claimsService = null;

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
} else {
  console.warn(
    'DATABASE_URL not set: starting backend with /api/health only (auth, claims & history routes disabled).'
  );
}

const app = createApp({ authService, historyRepo, claimsService });

app.listen(env.port, () => {
  console.log(`Verityx backend listening on http://localhost:${env.port}`);
});
