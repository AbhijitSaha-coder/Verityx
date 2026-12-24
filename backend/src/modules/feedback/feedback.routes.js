import express from 'express';
import { createRequireAuth } from '../../middleware/requireAuth.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_RATINGS = new Set(['helpful', 'unclear', 'disputed']);

export function createFeedbackRouter({ authService, feedbackRepo }) {
  const router = express.Router();
  const requireAuth = createRequireAuth(authService);

  router.use(requireAuth);

  router.post('/:claimId/feedback', async (req, res, next) => {
    try {
      const { claimId } = req.params;
      if (!UUID_PATTERN.test(claimId)) {
        return res.status(400).json({ error: 'Invalid claim ID format.' });
      }

      const rating =
        typeof req.body?.rating === 'string'
          ? req.body.rating.trim().toLowerCase()
          : '';
      if (!VALID_RATINGS.has(rating)) {
        return res.status(400).json({
          error: 'Rating must be one of: helpful, unclear, or disputed.',
        });
      }

      const note =
        typeof req.body?.note === 'string' ? req.body.note.trim() : null;
      if (note && note.length > 500) {
        return res
          .status(400)
          .json({ error: 'Feedback note must be 500 characters or fewer.' });
      }

      const exists = await feedbackRepo.claimExists(claimId);
      if (!exists) {
        return res.status(404).json({ error: 'Claim not found.' });
      }

      // Intentionally do NOT store req.user.userId in feedback (D01, FR-06)
      const feedback = await feedbackRepo.createFeedback({
        claimId,
        rating,
        note,
      });

      return res.status(201).json({ feedback });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
