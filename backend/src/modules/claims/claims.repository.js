export function createClaimsRepository(pool) {
  async function loadCitations(client, claimId) {
    const { rows } = await client.query(
      `SELECT citation_id, url, title, source_tier, excerpt
       FROM citations
       WHERE claim_id = $1
       ORDER BY created_at ASC`,
      [claimId]
    );
    return rows.map((row) => ({
      citationId: row.citation_id,
      url: row.url,
      title: row.title,
      sourceTier: row.source_tier || null,
      excerpt: row.excerpt || null,
    }));
  }

  function mapClaim(row, citations) {
    return {
      claimId: row.claim_id,
      claimText: row.normalized_text,
      verdict: row.verdict,
      summary: row.summary || null,
      indexed: row.indexed,
      citations,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : row.created_at,
      updatedAt:
        row.updated_at instanceof Date
          ? row.updated_at.toISOString()
          : row.updated_at,
    };
  }

  return {
    async findSubmissionByRequestId(userId, requestId) {
      const { rows } = await pool.query(
        `SELECT us.submission_id, us.claim_id, us.attachment_ref, us.created_at AS submitted_at,
                c.normalized_text, c.verdict, c.summary, c.indexed, c.created_at, c.updated_at
         FROM user_submissions us
         JOIN claims c ON c.claim_id = us.claim_id
         WHERE us.user_id = $1 AND us.request_id = $2`,
        [userId, requestId]
      );
      if (!rows[0]) return null;
      const citations = await loadCitations(pool, rows[0].claim_id);
      return {
        submissionId: rows[0].submission_id,
        attachmentRef: rows[0].attachment_ref || null,
        submittedAt:
          rows[0].submitted_at instanceof Date
            ? rows[0].submitted_at.toISOString()
            : rows[0].submitted_at,
        claim: mapClaim(rows[0], citations),
      };
    },

    async findClaimByHash(claimHash) {
      const { rows } = await pool.query(
        `SELECT claim_id, normalized_text, verdict, summary, indexed, created_at, updated_at
         FROM claims
         WHERE claim_hash = $1`,
        [claimHash]
      );
      if (!rows[0]) return null;
      const citations = await loadCitations(pool, rows[0].claim_id);
      return mapClaim(rows[0], citations);
    },

    async findSimilarClaim(normalizedText) {
      const { rows } = await pool.query(
        `SELECT claim_id, normalized_text, verdict, summary, indexed, created_at, updated_at,
                ts_rank(search_vector, plainto_tsquery('english', $1)) AS rank
         FROM claims
         WHERE search_vector @@ plainto_tsquery('english', $1)
           AND ts_rank(search_vector, plainto_tsquery('english', $1)) >= 0.05
         ORDER BY indexed DESC, rank DESC, updated_at DESC
         LIMIT 1`,
        [normalizedText]
      );
      if (!rows[0]) return null;
      const citations = await loadCitations(pool, rows[0].claim_id);
      return mapClaim(rows[0], citations);
    },

    async findClaimById(claimId) {
      const { rows } = await pool.query(
        `SELECT claim_id, normalized_text, verdict, summary, indexed, created_at, updated_at
         FROM claims
         WHERE claim_id = $1`,
        [claimId]
      );
      if (!rows[0]) return null;
      const citations = await loadCitations(pool, rows[0].claim_id);
      return mapClaim(rows[0], citations);
    },

    async createSubmissionForExistingClaim({
      userId,
      claimId,
      requestId,
      attachmentRef,
    }) {
      const { rows } = await pool.query(
        `INSERT INTO user_submissions (user_id, claim_id, request_id, attachment_ref)
         VALUES ($1, $2, $3, $4)
         RETURNING submission_id, created_at`,
        [userId, claimId, requestId, attachmentRef || null]
      );
      return {
        submissionId: rows[0].submission_id,
        submittedAt:
          rows[0].created_at instanceof Date
            ? rows[0].created_at.toISOString()
            : rows[0].created_at,
      };
    },

    async createClaimWithSubmission({
      userId,
      requestId,
      normalizedText,
      claimHash,
      verdict,
      summary,
      citations = [],
      attachmentRef,
    }) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const claimRes = await client.query(
          `INSERT INTO claims (normalized_text, claim_hash, verdict, summary, indexed)
           VALUES ($1, $2, $3, $4, FALSE)
           RETURNING claim_id, normalized_text, verdict, summary, indexed, created_at, updated_at`,
          [normalizedText, claimHash, verdict, summary || null]
        );
        const claimRow = claimRes.rows[0];

        const savedCitations = [];
        for (const citation of citations) {
          const ctRes = await client.query(
            `INSERT INTO citations (claim_id, url, title, source_tier, excerpt)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING citation_id, url, title, source_tier, excerpt`,
            [
              claimRow.claim_id,
              citation.url,
              citation.title,
              citation.sourceTier || null,
              citation.excerpt || null,
            ]
          );
          const ct = ctRes.rows[0];
          savedCitations.push({
            citationId: ct.citation_id,
            url: ct.url,
            title: ct.title,
            sourceTier: ct.source_tier || null,
            excerpt: ct.excerpt || null,
          });
        }

        const subRes = await client.query(
          `INSERT INTO user_submissions (user_id, claim_id, request_id, attachment_ref)
           VALUES ($1, $2, $3, $4)
           RETURNING submission_id, created_at`,
          [userId, claimRow.claim_id, requestId, attachmentRef || null]
        );

        await client.query('COMMIT');
        return {
          submissionId: subRes.rows[0].submission_id,
          submittedAt:
            subRes.rows[0].created_at instanceof Date
              ? subRes.rows[0].created_at.toISOString()
              : subRes.rows[0].created_at,
          claim: mapClaim(claimRow, savedCitations),
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
