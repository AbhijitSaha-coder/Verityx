import { createApp } from './app.js';
import { env } from './config/env.js';
import { createPool } from './db/pool.js';
import { createAuthRepository } from './modules/auth/auth.repository.js';
import { createAuthService } from './modules/auth/auth.service.js';

let authService = null;

if (env.databaseUrl) {
  const pool = createPool(env.databaseUrl);
  const authRepo = createAuthRepository(pool);
  authService = createAuthService({
    authRepo,
    sessionTtlHours: env.sessionTtlHours,
  });
} else {
  console.warn(
    'DATABASE_URL not set: starting backend with /api/health only (auth routes disabled).'
  );
}

const app = createApp({ authService });

app.listen(env.port, () => {
  console.log(`Verityx backend listening on http://localhost:${env.port}`);
});
