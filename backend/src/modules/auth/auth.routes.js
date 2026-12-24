import express from 'express';
import {
  createRequireAuth,
  extractBearerToken,
} from '../../middleware/requireAuth.js';
import { AuthError } from './auth.service.js';

export function createAuthRouter(authService) {
  const router = express.Router();
  const requireAuth = createRequireAuth(authService);

  router.post('/register', async (req, res, next) => {
    try {
      const result = await authService.register({
        username: req.body?.username,
        password: req.body?.password,
      });
      return res.status(201).json(result);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.status).json({
          error: err.message,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        });
      }
      if (err?.code === '23505') {
        return res.status(409).json({
          error: 'That username is already taken.',
          fieldErrors: { username: 'Choose a different username.' },
        });
      }
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const result = await authService.login({
        username: req.body?.username,
        password: req.body?.password,
      });
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.status).json({
          error: err.message,
          ...(err.fieldErrors ? { fieldErrors: err.fieldErrors } : {}),
        });
      }
      return next(err);
    }
  });

  router.post('/logout', async (req, res, next) => {
    try {
      await authService.logout(extractBearerToken(req));
      return res.status(204).end();
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.status(200).json({ user: req.user });
  });

  return router;
}
