import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 4000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS) || 24,
};
