export function createAuthRepository(pool) {
  return {
    async findUserByUsername(username) {
      const { rows } = await pool.query(
        `SELECT user_id, username, password_hash, role, domain_id, is_active, created_at
         FROM users
         WHERE username = $1`,
        [username]
      );
      return rows[0] || null;
    },

    async createUser({ username, passwordHash }) {
      const { rows } = await pool.query(
        `INSERT INTO users (username, password_hash, role)
         VALUES ($1, $2, 'end_user')
         RETURNING user_id, username, role, domain_id, created_at`,
        [username, passwordHash]
      );
      return rows[0];
    },

    async createSession({ userId, tokenHash, expiresAt }) {
      await pool.query(
        `INSERT INTO sessions (user_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [userId, tokenHash, expiresAt]
      );
    },

    async findActiveSessionByTokenHash(tokenHash) {
      const { rows } = await pool.query(
        `SELECT u.user_id, u.username, u.role, u.domain_id, s.expires_at
         FROM sessions s
         JOIN users u ON u.user_id = s.user_id
         WHERE s.token_hash = $1
           AND s.expires_at > NOW()
           AND u.is_active = TRUE`,
        [tokenHash]
      );
      return rows[0] || null;
    },

    async deleteSessionByTokenHash(tokenHash) {
      await pool.query(`DELETE FROM sessions WHERE token_hash = $1`, [
        tokenHash,
      ]);
    },
  };
}
