import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from './password.js';

const USERNAME_PATTERN = /^[a-z0-9_.-]{3,32}$/;
const MIN_PASSWORD_LENGTH = 8;

export class AuthError extends Error {
  constructor(status, message, fieldErrors = undefined) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function normalizeUsername(raw) {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function validateCredentials(rawUsername, rawPassword, { isRegister }) {
  const username = normalizeUsername(rawUsername);
  const password = typeof rawPassword === 'string' ? rawPassword : '';
  const fieldErrors = {};

  if (!username) {
    fieldErrors.username = 'Username is required.';
  } else if (isRegister && !USERNAME_PATTERN.test(username)) {
    fieldErrors.username =
      'Use 3-32 lowercase letters, numbers, dots, underscores, or hyphens.';
  }

  if (!password) {
    fieldErrors.password = 'Password is required.';
  } else if (isRegister && password.length < MIN_PASSWORD_LENGTH) {
    fieldErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new AuthError(400, 'Please fix the highlighted fields.', fieldErrors);
  }

  return { username, password };
}

function toPublicUser(user) {
  return {
    userId: user.user_id,
    username: user.username,
    role: user.role,
    domainId: user.domain_id ?? null,
  };
}

export function createAuthService({ authRepo, sessionTtlHours = 24 }) {
  async function issueSession(userId) {
    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + sessionTtlHours * 60 * 60 * 1000);
    await authRepo.createSession({ userId, tokenHash, expiresAt });
    return { token, expiresAt: expiresAt.toISOString() };
  }

  return {
    async register({ username: rawUsername, password: rawPassword }) {
      const { username, password } = validateCredentials(
        rawUsername,
        rawPassword,
        { isRegister: true }
      );

      const existing = await authRepo.findUserByUsername(username);
      if (existing) {
        throw new AuthError(409, 'That username is already taken.', {
          username: 'Choose a different username.',
        });
      }

      const passwordHash = hashPassword(password);
      const user = await authRepo.createUser({ username, passwordHash });
      const session = await issueSession(user.user_id);

      return { user: toPublicUser(user), ...session };
    },

    async login({ username: rawUsername, password: rawPassword }) {
      const { username, password } = validateCredentials(
        rawUsername,
        rawPassword,
        { isRegister: false }
      );

      const user = await authRepo.findUserByUsername(username);
      if (
        !user ||
        !user.is_active ||
        !verifyPassword(password, user.password_hash)
      ) {
        throw new AuthError(401, 'Invalid username or password.');
      }

      const session = await issueSession(user.user_id);
      return { user: toPublicUser(user), ...session };
    },

    async authenticateToken(token) {
      if (!token || typeof token !== 'string') {
        return null;
      }
      const tokenHash = hashSessionToken(token);
      const session = await authRepo.findActiveSessionByTokenHash(tokenHash);
      if (!session) {
        return null;
      }
      return toPublicUser(session);
    },

    async logout(token) {
      if (!token || typeof token !== 'string') {
        return;
      }
      await authRepo.deleteSessionByTokenHash(hashSessionToken(token));
    },
  };
}
