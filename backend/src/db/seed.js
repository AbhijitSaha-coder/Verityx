import { env } from '../config/env.js';
import { hashPassword } from '../modules/auth/password.js';
import { createPool } from './pool.js';

async function seed() {
  const pool = createPool(env.databaseUrl);
  try {
    // Seed initial domains (NFR-06)
    const healthDomain = await pool.query(
      `INSERT INTO domains (slug, name)
       VALUES ('health', 'Health & Wellness')
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
       RETURNING domain_id`
    );
    await pool.query(
      `INSERT INTO domains (slug, name)
       VALUES ('news', 'General News')
       ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name`
    );

    const healthDomainId = healthDomain.rows[0].domain_id;
    const demoPasswordHash = hashPassword('verityx-demo-123');

    // Demo reviewer accounts (local testing only; change/remove before production)
    await pool.query(
      `INSERT INTO users (username, password_hash, role, domain_id)
       VALUES ('lead_demo', $1, 'reviewer_lead', $2)
       ON CONFLICT (username) DO NOTHING`,
      [demoPasswordHash, healthDomainId]
    );
    await pool.query(
      `INSERT INTO users (username, password_hash, role, domain_id)
       VALUES ('checker_demo', $1, 'fact_checker', $2)
       ON CONFLICT (username) DO NOTHING`,
      [demoPasswordHash, healthDomainId]
    );

    console.log(
      'Seed complete: domains (health, news) and demo reviewer accounts ready.'
    );
  } finally {
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
