export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export function createRequireAuth(authService) {
  return async function requireAuth(req, res, next) {
    try {
      const token = extractBearerToken(req);
      const user = await authService.authenticateToken(token);
      if (!user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      req.user = user;
      req.sessionToken = token;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
