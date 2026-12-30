import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createAuthService } from '../auth/auth.service.js';
import { createClaimsService } from './claims.service.js';

function createInMemoryEnv(verifier) {
  const users = new Map();
  const sessions = new Map();
  const claims = new Map();
  const claimsByHash = new Map();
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

  const claimsRepo = {
    async findSubmissionByRequestId(userId, requestId) {
      const sub = [...submissions.values()].find(
        (s) => s.userId === userId && s.requestId === requestId
      );
      if (!sub) return null;
      return {
        submissionId: sub.submissionId,
        attachmentRef: sub.attachmentRef,
        submittedAt: sub.submittedAt,
        claim: claims.get(sub.claimId),
      };
    },
    async findClaimByHash(claimHash) {
      return claimsByHash.get(claimHash) || null;
    },
    async findSimilarClaim(normalizedText) {
      const targetWords = new Set(
        normalizedText
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 3)
      );
      if (targetWords.size === 0) return null;
      for (const claim of claims.values()) {
        const claimWords = new Set(
          claim.claimText
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .split(/\s+/)
            .filter((w) => w.length > 3)
        );
        const allMatch = [...targetWords].every((w) => claimWords.has(w));
        if (allMatch) return claim;
      }
      return null;
    },
    async findClaimById(claimId) {
      return claims.get(claimId) || null;
    },
    async createSubmissionForExistingClaim({
      userId,
      claimId,
      requestId,
      attachmentRef,
    }) {
      const submissionId = crypto.randomUUID();
      const submittedAt = new Date().toISOString();
      submissions.set(submissionId, {
        submissionId,
        userId,
        claimId,
        requestId,
        attachmentRef,
        submittedAt,
      });
      return { submissionId, submittedAt };
    },
    async createClaimWithSubmission({
      userId,
      requestId,
      normalizedText,
      claimHash,
      verdict,
      summary,
      citations,
      attachmentRef,
    }) {
      const claimId = crypto.randomUUID();
      const now = new Date().toISOString();
      const claim = {
        claimId,
        claimText: normalizedText,
        verdict,
        summary,
        indexed: false,
        citations,
        createdAt: now,
        updatedAt: now,
      };
      claims.set(claimId, claim);
      claimsByHash.set(claimHash, claim);

      const submissionId = crypto.randomUUID();
      submissions.set(submissionId, {
        submissionId,
        userId,
        claimId,
        requestId,
        attachmentRef,
        submittedAt: now,
      });
      return { submissionId, submittedAt: now, claim };
    },
  };

  const authService = createAuthService({ authRepo });
  const claimsService = createClaimsService({ claimsRepo, verifier });
  const app = createApp({ authService, claimsService });

  return { app, claims, submissions };
}

test('FR-02 strips user identity before calling verifier and caches for repeat users', async () => {
  const receivedArgs = [];
  const verifier = {
    async verifyClaim(payload) {
      receivedArgs.push(payload);
      return {
        verdict: 'false',
        summary: 'No clinical evidence.',
        citations: [
          {
            url: 'https://example.org/study',
            title: 'Clinical Study',
          },
        ],
      };
    },
  };

  const { app } = createInMemoryEnv(verifier);

  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_01', password: 'strongpassword123' });
  const bob = await request(app)
    .post('/api/auth/register')
    .send({ username: 'bob_01', password: 'strongpassword123' });

  const first = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({
      claimText: '  Garlic soup   cures indigestion immediately ',
      requestId: 'req-1',
    });

  assert.equal(first.status, 201);
  assert.equal(first.body.cacheHit, false);
  assert.equal(first.body.claim.verdict, 'false');
  assert.equal(first.body.claim.citations.length, 1);

  // Outbound verifier payload must contain ONLY normalizedText (D01, D05)
  assert.equal(receivedArgs.length, 1);
  assert.deepEqual(Object.keys(receivedArgs[0]), ['normalizedText']);

  // Second user submitting same claim hits already-checked index (D03)
  const second = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${bob.body.token}`)
    .send({
      claimText: 'garlic soup cures indigestion immediately',
      requestId: 'req-bob-1',
    });

  assert.equal(second.status, 200);
  assert.equal(second.body.cacheHit, true);
  assert.equal(second.body.claim.claimId, first.body.claim.claimId);
  assert.equal(receivedArgs.length, 1);
});

test('FR-02 duplicate requestId returns original submission without re-verifying', async () => {
  let calls = 0;
  const verifier = {
    async verifyClaim() {
      calls += 1;
      return { verdict: 'uncertain', summary: 'Needs review.', citations: [] };
    },
  };

  const { app, submissions } = createInMemoryEnv(verifier);
  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_01', password: 'strongpassword123' });

  const first = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Novel claim to verify', requestId: 'same-id' });

  const retry = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Novel claim to verify', requestId: 'same-id' });

  assert.equal(retry.status, 200);
  assert.equal(retry.body.duplicateRequest, true);
  assert.equal(retry.body.submissionId, first.body.submissionId);
  assert.equal(submissions.size, 1);
  assert.equal(calls, 1);
});

test('FR-02/FR-05 downgrades uncited definite verdicts to uncertain and tracks status', async () => {
  const verifier = {
    async verifyClaim() {
      return { verdict: 'verified', summary: 'Trust me!', citations: [] };
    },
  };

  const { app } = createInMemoryEnv(verifier);
  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_01', password: 'strongpassword123' });

  const created = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Uncited definite claim test' });

  assert.equal(created.status, 201);
  assert.equal(created.body.claim.verdict, 'uncertain');

  const statusRes = await request(app)
    .get(`/api/claims/${created.body.claim.claimId}`)
    .set('Authorization', `Bearer ${alice.body.token}`);

  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.body.claim.verdict, 'uncertain');
});

test('FR-02 rejects empty claim and verifier errors without fabricating verdict', async () => {
  const failingVerifier = {
    async verifyClaim() {
      throw new Error('timeout');
    },
  };

  const { app, claims } = createInMemoryEnv(failingVerifier);
  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_01', password: 'strongpassword123' });

  const empty = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: '   ' });
  assert.equal(empty.status, 400);
  assert.ok(empty.body.fieldErrors.claimText);

  const failed = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Claim when verifier times out' });
  assert.equal(failed.status, 503);
  assert.equal(claims.size, 0);
});

test('FR-02 full-text fallback matches rephrased claim without calling verifier again (D08)', async () => {
  let calls = 0;
  const verifier = {
    async verifyClaim() {
      calls += 1;
      return {
        verdict: 'false',
        summary: 'No clinical evidence.',
        citations: [{ url: 'https://example.org/nhs', title: 'NHS Guidance' }],
      };
    },
  };

  const { app } = createInMemoryEnv(verifier);
  const alice = await request(app)
    .post('/api/auth/register')
    .send({ username: 'alice_ft', password: 'strongpassword123' });

  const first = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Garlic soup cures indigestion quickly' });

  assert.equal(first.status, 201);
  assert.equal(first.body.cacheHit, false);

  const rephrased = await request(app)
    .post('/api/claims/verify')
    .set('Authorization', `Bearer ${alice.body.token}`)
    .send({ claimText: 'Indigestion garlic soup cures?' });

  assert.equal(rephrased.status, 200);
  assert.equal(rephrased.body.cacheHit, true);
  assert.equal(rephrased.body.matchType, 'full_text');
  assert.equal(rephrased.body.claim.claimId, first.body.claim.claimId);
  assert.equal(calls, 1);
});
