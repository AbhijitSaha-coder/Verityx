import pg from 'pg';

const { Pool } = pg;

export function createPool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to connect to PostgreSQL.');
  }
  return new Pool({ connectionString: databaseUrl });
}
