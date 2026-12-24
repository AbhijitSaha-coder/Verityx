export function createHistoryRepository(pool) {
  return {
    async listByUser(userId) {
      const { rows } = await pool.query(
        `SELECT
           us.submission_id,
           us.claim_id,
           us.attachment_ref,
           us.created_at,
           c.normalized_text AS claim_text,
           c.verdict,
           c.summary,
           COALESCE(
             json_agg(
               json_build_object(
                 'citationId', ct.citation_id,
                 'url', ct.url,
                 'title', ct.title,
                 'sourceTier', ct.source_tier,
                 'excerpt', ct.excerpt
               )
               ORDER BY ct.created_at ASC
             ) FILTER (WHERE ct.citation_id IS NOT NULL),
             '[]'::json
           ) AS citations
         FROM user_submissions us
         JOIN claims c ON c.claim_id = us.claim_id
         LEFT JOIN citations ct ON ct.claim_id = c.claim_id
         WHERE us.user_id = $1
         GROUP BY us.submission_id, c.claim_id
         ORDER BY us.created_at DESC`,
        [userId]
      );

      return rows.map((row) => ({
        submissionId: row.submission_id,
        claimId: row.claim_id,
        claimText: row.claim_text,
        verdict: row.verdict,
        summary: row.summary || null,
        attachmentRef: row.attachment_ref || null,
        citations: row.citations || [],
        createdAt:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : row.created_at,
      }));
    },

    async deleteByIdForUser(submissionId, userId) {
      const { rowCount } = await pool.query(
        `DELETE FROM user_submissions
         WHERE submission_id = $1 AND user_id = $2`,
        [submissionId, userId]
      );
      return rowCount > 0;
    },
  };
}
