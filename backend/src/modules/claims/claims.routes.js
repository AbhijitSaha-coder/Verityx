import express from 'express';
import { createRequireAuth } from '../../middleware/requireAuth.js';
import { ClaimError } from './claims.service.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createClaimsRouter({ authService, claimsService }) {
  const router = express.Router();
  const requireAuth = createRequireAuth(authService);

  router.use(requireAuth);

  router.post('/verify', async (req, res, next) => {
    try {
      const result = await claimsService.submitClaim({
        userId: req.user.userId,
        claimText: req.body?.claimText,
        requestId: req.body?.requestId,
        attachmentRef: req.body?.attachmentRef,
      });
      const statusCode = result.cacheHit ? 200 : 201;
      return res.status(statusCode).json(result);
    } catch (err) {
      if (err instanceof ClaimError) {
        return res.status(err.status).json({
          error: err.message,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        });
      }
      return next(err);
    }
  });

  router.get('/:claimId', async (req, res, next) => {
    try {
      const { claimId } = req.params;
      if (!UUID_PATTERN.test(claimId)) {
        return res.status(400).json({ error: 'Invalid claim ID format.' });
      }
      const claim = await claimsService.getClaimStatus(claimId);
      return res.status(200).json({ claim });
    } catch (err) {
      if (err instanceof ClaimError) {
        return res.status(err.status).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}
