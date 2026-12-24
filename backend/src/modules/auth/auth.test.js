import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createAuthService } from './auth.service.js';

function createInMemoryAuthRepo() {
  const users = new Map();
  const sessions = new Map();

  return {
    async findUserByUsername(username) {
      return users.get(username) || null;
    },

    async createUser({ username, passwordHash }) {
      if (users.has(username)) {
        const err = new Error('duplicate');
        err.code = '23505';
        throw err;
      }
      const user = {
        user_id: crypto.randomUUID(),
        username,
        password_hash: passwordHash,
        role: 'end_user',
        domain_id: null,
        is_active: true,
        created_at: new Date(),
      };
      users.set(username, user);
      return { ...user };
    },

    async createSession({ userId, tokenHash, expiresAt }) {
      sessions.set(tokenHash, { userId, expiresAt });
    },

    async findActiveSessionByTokenHash(tokenHash) {
      const session = sessions.get(tokenHash);
      if (!session || session.expiresAt <= new Date()) {
        return null;
      }
      const user = [...users.values()].find(
        (u) => u.user_id === session.userId
      );
      if (!user || !user.is_active) {
        return null;
      }
      return {
        user_id: user.user_id,
        username: user.username,
        role: user.role,
        domain_id: user.domain_id,
        expires_at: session.expiresAt,
      };
    },

    async deleteSessionByTokenHash(tokenHash) {
      sessions.delete(tokenHash);
    },
  };
}

function setupApp() {
  const authService = createAuthService({ authRepo: createInMemoryAuthRepo() });
  return createApp({ authService });
}

test('FR-01 register creates minimal user and session without exposing passwordHash', async () => {
  const app = setupApp();

  const res = await request(app)
    .post('/api/auth/register')
    .send({ username: 'Alice_01', password: 'strongpassword123' });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.username, 'alice_01');
  assert.equal(res.body.user.role, 'end_user');
  assert.equal(res.body.user.password_hash, undefined);
  assert.equal(typeof res.body.token, 'string');

  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${res.body.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.username, 'alice_01');
});

test('FR-01 register rejects duplicate username and invalid inputs', async () => {
  const app = setupApp();

  const bad = await request(app)
    .post('/api/auth/register')
    .send({ username: 'x', password: '123' });
  assert.equal(bad.status, 400);
  assert.ok(bad.body.fieldErrors.username);
  assert.ok(bad.body.fieldErrors.password);

  await request(app)
    .post('/api/auth/register')
    .send({ username: 'bob_user', password: 'strongpassword123' });

  const dup = await request(app)
    .post('/api/auth/register')
    .send({ username: 'bob_user', password: 'strongpassword123' });
  assert.equal(dup.status, 409);
});

test('FR-01 login rejects wrong password and logout revokes session', async () => {
  const app = setupApp();

  await request(app)
    .post('/api/auth/register')
    .send({ username: 'carol_01', password: 'correcthorsebattery' });

  const wrong = await request(app)
    .post('/api/auth/login')
    .send({ username: 'carol_01', password: 'wrongpassword' });
  assert.equal(wrong.status, 401);

  const login = await request(app)
    .post('/api/auth/login')
    .send({ username: 'carol_01', password: 'correcthorsebattery' });
  assert.equal(login.status, 200);

  const logout = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(logout.status, 204);

  const afterLogout = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(afterLogout.status, 401);
});

test('FR-01 /api/auth/me denies missing token', async () => {
  const app = setupApp();
  const res = await request(app).get('/api/auth/me');
  assert.equal(res.status, 401);
});
