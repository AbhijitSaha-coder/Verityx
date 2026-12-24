import { createApp } from './app.js';
import { env } from './config/env.js';
import { createPool } from './db/pool.js';
import { createAuthRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';
import { createHistoryRepository } from './modules/history/history.repository.js';

let authService = null;
let historyRepo = null;

if (env.databaseUrl) {
  const pool = createPool(env.databaseUrl);
  const authRepo = createAuthRepository(pool);
  authService = createAuthService({
    authRepo,
    sessionTtlHours: env.sessionTtlHours,
  });
  historyRepo = createHistoryRepository(pool);
} else {
  console.warn(
    'DATABASE_URL not set: starting backend with /api/health only (auth & history routes disabled).'
  );
}

const app = createApp({ authService, historyRepo });

app.listen(env.port, () => {
  console.log(`Verityx backend listening on http://localhost:${env.port}`);
});
