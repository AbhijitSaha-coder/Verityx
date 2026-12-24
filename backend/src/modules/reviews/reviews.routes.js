import express from 'express';
import { createRequireAuth } from '../../middleware/requireAuth.js';
import { requireRole } from '../../middleware/requireRole.js';
import { ReviewError } from './reviews.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createReviewsRouter({ authService, reviewsService }) {
  const router = express.Router();
  const requireAuth = createRequireAuth(authService);

  router.use(requireAuth);

  // FR-07 & FR-09: Reviewer Lead views anonymized queue
  router.get('/queue', requireRole('reviewer_lead'), async (req, res, next) => {
    try {
      const status =
        typeof req.query.status === 'string'
          ? req.query.status.trim().toLowerCase()
          : undefined;
      const items = await reviewsService.getQueue({
        domainId: req.user.domainId || null,
        status: status || undefined,
      });
      return res.status(200).json({ items });
    } catch (err) {
      return next(err);
    }
  });

  // FR-08: Reviewer Lead assigns claim (returns 409 Conflict if already assigned)
  router.post(
    '/claims/:claimId/assign',
    requireRole('reviewer_lead'),
    async (req, res, next) => {
      try {
        const { claimId } = req.params;
        if (!UUID_PATTERN.test(claimId)) {
          return res.status(400).json({ error: 'Invalid claim ID format.' });
        }
        const assignment = await reviewsService.assignClaim({
          claimId,
          leadId: req.user.userId,
          checkerId: req.body?.checkerId,
        });
        return res.status(201).json({ assignment });
      } catch (err) {
        if (err instanceof ReviewError) {
          return res.status(err.status).json({ error: err.message });
        }
        return next(err);
      }
    }
  );

  // FR-10: Reviewer Lead approves resolved claim for already-checked index
  router.post(
    '/claims/:claimId/approve',
    requireRole('reviewer_lead'),
    async (req, res, next) => {
      try {
        const { claimId } = req.params;
        if (!UUID_PATTERN.test(claimId)) {
          return res.status(400).json({ error: 'Invalid claim ID format.' });
        }
        const result = await reviewsService.approveForIndex({
          claimId,
          leadId: req.user.userId,
        });
        return res.status(200).json(result);
      } catch (err) {
        if (err instanceof ReviewError) {
          return res.status(err.status).json({ error: err.message });
        }
        return next(err);
      }
    }
  );

  // FR-11: Fact-Checker views assigned anonymized claims
  router.get(
    '/assigned',
    requireRole('fact_checker'),
    async (req, res, next) => {
      try {
        const items = await reviewsService.getAssignedClaims(req.user.userId);
        return res.status(200).json({ items });
      } catch (err) {
        return next(err);
      }
    }
  );

  // FR-12 & FR-13: Fact-Checker resolves assigned claim with remarks + citations
  router.patch(
    '/claims/:claimId/resolve',
    requireRole('fact_checker'),
    async (req, res, next) => {
      try {
        const { claimId } = req.params;
        if (!UUID_PATTERN.test(claimId)) {
          return res.status(400).json({ error: 'Invalid claim ID format.' });
        }
        const result = await reviewsService.resolveClaim({
          claimId,
          checkerId: req.user.userId,
          verdict: req.body?.verdict,
          remarks: req.body?.remarks,
          citations: req.body?.citations,
        });
        return res.status(200).json(result);
      } catch (err) {
        if (err instanceof ReviewError) {
          return res.status(err.status).json({ error: err.message });
        }
        return next(err);
      }
    }
  );

  return router;
}
