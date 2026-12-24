export function createReviewsRepository(pool) {
  return {
    async listQueueByDomain({ domainId, status }) {
      const params = [domainId];
      let statusClause = '';
      if (status) {
        params.push(status);
        statusClause = `AND c.verdict = $${params.length}`;
      }

      // Never selects or exposes submitting user_id (NFR-03)
      const { rows } = await pool.query(
        `SELECT
           c.claim_id,
           c.domain_id,
           c.normalized_text AS claim_text,
           c.verdict,
           c.summary,
           c.indexed,
           c.created_at,
           ra.assignment_id,
           ra.checker_id,
           ra.status AS assignment_status
         FROM claims c
         LEFT JOIN review_assignments ra ON ra.claim_id = c.claim_id
         WHERE ($1::uuid IS NULL OR c.domain_id = $1 OR c.domain_id IS NULL)
           ${statusClause}
         ORDER BY c.created_at ASC`,
        params
      );

      return rows.map((row) => ({
        claimId: row.claim_id,
        domainId: row.domain_id,
        claimText: row.claim_text,
        verdict: row.verdict,
        summary: row.summary || null,
        indexed: row.indexed,
        assignmentStatus: row.assignment_status || 'unassigned',
        checkerId: row.checker_id || null,
        createdAt:
          row.created_at instanceof Date
            ? row.created_at.toISOString()
            : row.created_at,
      }));
    },

    async listAssignedToChecker(checkerId) {
      const { rows } = await pool.query(
        `SELECT
           c.claim_id,
           c.domain_id,
           c.normalized_text AS claim_text,
           c.verdict,
           c.summary,
           ra.assignment_id,
           ra.status AS assignment_status,
           ra.updated_at
         FROM review_assignments ra
         JOIN claims c ON c.claim_id = ra.claim_id
         WHERE ra.checker_id = $1
         ORDER BY ra.updated_at DESC`,
        [checkerId]
      );

      return rows.map((row) => ({
        claimId: row.claim_id,
        domainId: row.domain_id,
        claimText: row.claim_text,
        verdict: row.verdict,
        summary: row.summary || null,
        assignmentId: row.assignment_id,
        assignmentStatus: row.assignment_status,
        updatedAt:
          row.updated_at instanceof Date
            ? row.updated_at.toISOString()
            : row.updated_at,
      }));
    },

    async assignClaim({ claimId, leadId, checkerId }) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const claimRes = await client.query(
          `SELECT claim_id, verdict FROM claims WHERE claim_id = $1 FOR UPDATE`,
          [claimId]
        );
        if (!claimRes.rows[0]) {
          await client.query('ROLLBACK');
          return { outcome: 'not_found' };
        }

        const existingRes = await client.query(
          `SELECT assignment_id FROM review_assignments WHERE claim_id = $1`,
          [claimId]
        );
        if (existingRes.rows[0]) {
          await client.query('ROLLBACK');
          return { outcome: 'conflict' };
        }

        const insertRes = await client.query(
          `INSERT INTO review_assignments (claim_id, lead_id, checker_id, status)
           VALUES ($1, $2, $3, 'assigned')
           RETURNING assignment_id, claim_id, checker_id, status, created_at`,
          [claimId, leadId, checkerId]
        );

        await client.query(
          `INSERT INTO status_history (claim_id, actor_user_id, previous_status, new_status, remarks)
           VALUES ($1, $2, $3, 'assigned', 'Assigned to fact-checker')`,
          [claimId, leadId, claimRes.rows[0].verdict]
        );

        await client.query('COMMIT');
        const row = insertRes.rows[0];
        return {
          outcome: 'assigned',
          assignment: {
            assignmentId: row.assignment_id,
            claimId: row.claim_id,
            checkerId: row.checker_id,
            status: row.status,
          },
        };
      } catch (err) {
        await client.query('ROLLBACK');
        if (err?.code === '23505') {
          return { outcome: 'conflict' };
        }
        throw err;
      } finally {
        client.release();
      }
    },

    async resolveClaim({
      claimId,
      checkerId,
      verdict,
      remarks,
      citations = [],
    }) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const assignmentRes = await client.query(
          `SELECT assignment_id, checker_id
           FROM review_assignments
           WHERE claim_id = $1
           FOR UPDATE`,
          [claimId]
        );
        const assignment = assignmentRes.rows[0];
        if (!assignment) {
          await client.query('ROLLBACK');
          return { outcome: 'not_found' };
        }
        if (assignment.checker_id !== checkerId) {
          await client.query('ROLLBACK');
          return { outcome: 'forbidden' };
        }

        const claimRes = await client.query(
          `SELECT verdict FROM claims WHERE claim_id = $1 FOR UPDATE`,
          [claimId]
        );
        const previousVerdict = claimRes.rows[0].verdict;

        await client.query(
          `UPDATE claims
           SET verdict = $1, summary = $2, updated_at = NOW()
           WHERE claim_id = $3`,
          [verdict, remarks, claimId]
        );

        for (const citation of citations) {
          await client.query(
            `INSERT INTO citations (claim_id, url, title, source_tier, excerpt)
             VALUES ($1, $2, $3, $4, $5)`,
            [
              claimId,
              citation.url,
              citation.title,
              citation.sourceTier || null,
              citation.excerpt || null,
            ]
          );
        }

        await client.query(
          `UPDATE review_assignments
           SET status = 'resolved', updated_at = NOW()
           WHERE claim_id = $1`,
          [claimId]
        );

        await client.query(
          `INSERT INTO status_history (claim_id, actor_user_id, previous_status, new_status, remarks)
           VALUES ($1, $2, $3, $4, $5)`,
          [claimId, checkerId, previousVerdict, verdict, remarks]
        );

        await client.query('COMMIT');
        return { outcome: 'resolved', claimId, verdict, remarks };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },

    async approveForIndex({ claimId, leadId }) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        const claimRes = await client.query(
          `SELECT claim_id, verdict FROM claims WHERE claim_id = $1 FOR UPDATE`,
          [claimId]
        );
        const claim = claimRes.rows[0];
        if (!claim) {
          await client.query('ROLLBACK');
          return { outcome: 'not_found' };
        }

        const citationRes = await client.query(
          `SELECT COUNT(*)::int AS count FROM citations WHERE claim_id = $1`,
          [claimId]
        );
        const citationCount = citationRes.rows[0].count;
        if (
          (claim.verdict === 'verified' || claim.verdict === 'false') &&
          citationCount === 0
        ) {
          await client.query('ROLLBACK');
          return { outcome: 'missing_citations' };
        }

        await client.query(
          `UPDATE claims SET indexed = TRUE, updated_at = NOW() WHERE claim_id = $1`,
          [claimId]
        );

        await client.query(
          `INSERT INTO status_history (claim_id, actor_user_id, previous_status, new_status, remarks)
           VALUES ($1, $2, $3, 'indexed', 'Approved for already-checked index')`,
          [claimId, leadId, claim.verdict]
        );

        await client.query('COMMIT');
        return { outcome: 'approved', claimId, indexed: true };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    },
  };
}
