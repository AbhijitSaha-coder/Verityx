import express from 'express';
import { createRequireAuth } from '../../middleware/requireAuth.js';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createHistoryRouter({ authService, historyRepo }) {
  const router = express.Router();
  const requireAuth = createRequireAuth(authService);

  router.use(requireAuth);

  router.get('/', async (req, res, next) => {
    try {
      const items = await historyRepo.listByUser(req.user.userId);
      return res.status(200).json({ items });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/:submissionId', async (req, res, next) => {
    try {
      const { submissionId } = req.params;
      if (!UUID_PATTERN.test(submissionId)) {
        return res.status(400).json({ error: 'Invalid submission ID format.' });
      }

      const deleted = await historyRepo.deleteByIdForUser(
        submissionId,
        req.user.userId
      );
      if (!deleted) {
        // Return 404 whether missing or owned by another user to avoid leaking IDs (NFR-03)
        return res.status(404).json({ error: 'History entry not found.' });
      }

      return res.status(204).end();
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
