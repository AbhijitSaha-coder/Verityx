import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createAuthService } from '../auth/auth.service.js';

function createInMemoryRepos() {
  const users = new Map();
  const sessions = new Map();
  const claims = new Map();
  const submissions = new Map();

  const authRepo = {
    async findUserByUsername(username) {
      return users.get(username) || null;
    },
    async createUser({ username, passwordHash }) {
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
      if (!session || session.expiresAt <= new Date()) return null;
      const user = [...users.values()].find(
        (u) => u.user_id === session.userId
      );
      if (!user || !user.is_active) return null;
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

  const historyRepo = {
    async listByUser(userId) {
      return [...submissions.values()]
        .filter((s) => s.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((s) => {
          const claim = claims.get(s.claimId);
          return {
            submissionId: s.submissionId,
            claimId: s.claimId,
            claimText: claim.normalizedText,
            verdict: claim.verdict,
            summary: claim.summary,
            attachmentRef: null,
            citations: claim.citations,
            createdAt: s.createdAt,
          };
        });
    },
    async deleteByIdForUser(submissionId, userId) {
      const entry = submissions.get(submissionId);
      if (!entry || entry.userId !== userId) {
        return false;
      }
      submissions.delete(submissionId);
      return true;
    },
  };

  return { authRepo, historyRepo, claims, submissions };
}

async function setupWithTwoUsers() {
  const { authRepo, historyRepo, claims, submissions } = createInMemoryRepos();
  const authService = createAuthService({ authRepo });
  const app = createApp({ authService, historyRepo });

  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_01', password: 'strongpassword123' });
  const bob = await request(app)
    .post('/api/auth/register')
    .send({ username: 'bob_01', password: 'strongpassword123' });

  const claimId = crypto.randomUUID();
  claims.set(claimId, {
    claimId,
    normalizedText: 'Drinking garlic soup cures indigestion immediately',
    verdict: 'false',
    summary: 'No clinical evidence supports this viral remedy.',
    citations: [
      {
        citationId: crypto.randomUUID(),
        url: 'https://example.org/clinical-review',
        title: 'Digestive Health Review',
      },
    ],
  });

  const aliceSubId = crypto.randomUUID();
  const bobSubId = crypto.randomUUID();

  submissions.set(aliceSubId, {
    submissionId: aliceSubId,
    userId: alice.body.user.userId,
    claimId,
    createdAt: '2026-12-24T10:00:00.000Z',
  });
  submissions.set(bobSubId, {
    submissionId: bobSubId,
    userId: bob.body.user.userId,
    claimId,
    createdAt: '2026-12-24T11:00:00.000Z',
  });

  return {
    app,
    aliceToken: alice.body.token,
    bobToken: bob.body.token,
    claimId,
    aliceSubId,
    bobSubId,
    claims,
    submissions,
  };
}

test('FR-04 unauthenticated requests return 401', async () => {
  const { app, aliceSubId } = await setupWithTwoUsers();

  const listRes = await request(app).get('/api/history');
  assert.equal(listRes.status, 401);

  const delRes = await request(app).delete(`/api/history/${aliceSubId}`);
  assert.equal(delRes.status, 401);
});

test('FR-04 user sees only their own submissions', async () => {
  const { app, aliceToken, aliceSubId } = await setupWithTwoUsers();

  const res = await request(app)
    .get('/api/history')
    .set('Authorization', `Bearer ${aliceToken}`);

  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 1);
  assert.equal(res.body.items[0].submissionId, aliceSubId);
  assert.equal(res.body.items[0].verdict, 'false');
  assert.equal(res.body.items[0].citations.length, 1);
});

test('FR-04 hard-deletes own entry while preserving anonymized claim', async () => {
  const { app, aliceToken, aliceSubId, claimId, claims, submissions } =
    await setupWithTwoUsers();

  const del = await request(app)
    .delete(`/api/history/${aliceSubId}`)
    .set('Authorization', `Bearer ${aliceToken}`);
  assert.equal(del.status, 204);
  assert.equal(submissions.has(aliceSubId), false);
  assert.equal(claims.has(claimId), true);
});

test('FR-04 cross-user delete returns 404 and leaves other user data intact', async () => {
  const { app, aliceToken, bobSubId, submissions } = await setupWithTwoUsers();

  const del = await request(app)
    .delete(`/api/history/${bobSubId}`)
    .set('Authorization', `Bearer ${aliceToken}`);
  assert.equal(del.status, 404);
  assert.equal(submissions.has(bobSubId), true);
});

test('FR-04 malformed submissionId returns 400', async () => {
  const { app, aliceToken } = await setupWithTwoUsers();

  const del = await request(app)
    .delete('/api/history/not-a-uuid')
    .set('Authorization', `Bearer ${aliceToken}`);
  assert.equal(del.status, 400);
});
