export function createFeedbackRepository(pool) {
  return {
    async claimExists(claimId) {
      const { rowCount } = await pool.query(
        `SELECT 1 FROM claims WHERE claim_id = $1`,
        [claimId]
      );
      return rowCount > 0;
    },

    async createFeedback({ claimId, rating, note }) {
      const { rows } = await pool.query(
        `INSERT INTO feedback (claim_id, rating, note)
         VALUES ($1, $2, $3)
         RETURNING feedback_id, claim_id, rating, note, created_at`,
        [claimId, rating, note || null]
      );
      const row = rows[0];
      return {
        feedbackId: row.feedback_id,
        claimId: row.claim_id,
        rating: row.rating,
        note: row.note || null,
        createdAt:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : row.created_at,
      };
    },
  };
}
