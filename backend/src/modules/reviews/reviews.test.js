import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../../app.js';
import { createAuthService } from '../auth/auth.service.js';
import { hashPassword } from '../auth/password.js';
import { createReviewsService } from './reviews.service.js';

function createInMemoryEnv() {
  const users = new Map();
  const sessions = new Map();
  const claims = new Map();
  const citations = new Map();
  const assignments = new Map();
  const statusHistory = [];
  const feedbacks = [];

  const authRepo = {
    async findUserByUsername(username) {
      return users.get(username) || null;
    },
    async createUser({
      username,
      passwordHash,
      role = 'end_user',
      domainId = null,
    }) {
      const user = {
        user_id: crypto.randomUUID(),
        username,
        password_hash: passwordHash,
        role,
        domain_id: domainId,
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

  const feedbackRepo = {
    async claimExists(claimId) {
      return claims.has(claimId);
    },
    async createFeedback({ claimId, rating, note }) {
      const record = {
        feedbackId: crypto.randomUUID(),
        claimId,
        rating,
        note: note || null,
        createdAt: new Date().toISOString(),
      };
      feedbacks.push(record);
      return record;
    },
  };

  const reviewsRepo = {
    async listQueueByDomain({ domainId, status }) {
      return [...claims.values()]
        .filter((c) => !domainId || c.domainId === domainId)
        .filter((c) => !status || c.verdict === status)
        .map((c) => {
          const assignment = assignments.get(c.claimId);
          return {
            claimId: c.claimId,
            domainId: c.domainId,
            claimText: c.normalizedText,
            verdict: c.verdict,
            summary: c.summary,
            indexed: c.indexed,
            assignmentStatus: assignment ? assignment.status : 'unassigned',
            checkerId: assignment ? assignment.checkerId : null,
            createdAt: c.createdAt,
          };
        });
    },
    async listAssignedToChecker(checkerId) {
      return [...assignments.values()]
        .filter((a) => a.checkerId === checkerId)
        .map((a) => {
          const c = claims.get(a.claimId);
          return {
            claimId: c.claimId,
            domainId: c.domainId,
            claimText: c.normalizedText,
            verdict: c.verdict,
            summary: c.summary,
            assignmentId: a.assignmentId,
            assignmentStatus: a.status,
          };
        });
    },
    async assignClaim({ claimId, leadId, checkerId }) {
      const claim = claims.get(claimId);
      if (!claim) return { outcome: 'not_found' };
      if (assignments.has(claimId)) return { outcome: 'conflict' };

      const assignment = {
        assignmentId: crypto.randomUUID(),
        claimId,
        leadId,
        checkerId,
        status: 'assigned',
      };
      assignments.set(claimId, assignment);
      statusHistory.push({
        claimId,
        actorUserId: leadId,
        previousStatus: claim.verdict,
        newStatus: 'assigned',
      });
      return { outcome: 'assigned', assignment };
    },
    async resolveClaim({
      claimId,
      checkerId,
      verdict,
      remarks,
      citations: newCitations,
    }) {
      const assignment = assignments.get(claimId);
      if (!assignment) return { outcome: 'not_found' };
      if (assignment.checkerId !== checkerId) return { outcome: 'forbidden' };

      const claim = claims.get(claimId);
      const prev = claim.verdict;
      claim.verdict = verdict;
      claim.summary = remarks;
      const list = citations.get(claimId) || [];
      for (const ct of newCitations) {
        list.push(ct);
      }
      citations.set(claimId, list);
      assignment.status = 'resolved';
      statusHistory.push({
        claimId,
        actorUserId: checkerId,
        previousStatus: prev,
        newStatus: verdict,
        remarks,
      });
      return { outcome: 'resolved', claimId, verdict, remarks };
    },
    async approveForIndex({ claimId, leadId }) {
      const claim = claims.get(claimId);
      if (!claim) return { outcome: 'not_found' };
      const list = citations.get(claimId) || [];
      if (
        (claim.verdict === 'verified' || claim.verdict === 'false') &&
        list.length === 0
      ) {
        return { outcome: 'missing_citations' };
      }
      claim.indexed = true;
      statusHistory.push({
        claimId,
        actorUserId: leadId,
        previousStatus: claim.verdict,
        newStatus: 'indexed',
      });
      return { outcome: 'approved', claimId, indexed: true };
    },
  };

  const authService = createAuthService({ authRepo });
  const reviewsService = createReviewsService({ reviewsRepo });
  const app = createApp({ authService, feedbackRepo, reviewsService });

  return { app, authRepo, claims, feedbacks, statusHistory };
}

async function seedUsersAndClaim() {
  const env = createInMemoryEnv();
  const domainId = crypto.randomUUID();
  const pwHash = hashPassword('strongpassword123');

  await env.authRepo.createUser({
    username: 'lead_1',
    passwordHash: pwHash,
    role: 'reviewer_lead',
    domainId,
  });
  await env.authRepo.createUser({
    username: 'lead_2',
    passwordHash: pwHash,
    role: 'reviewer_lead',
    domainId,
  });
  const checker1 = await env.authRepo.createUser({
    username: 'checker_1',
    passwordHash: pwHash,
    role: 'fact_checker',
    domainId,
  });
  const checker2 = await env.authRepo.createUser({
    username: 'checker_2',
    passwordHash: pwHash,
    role: 'fact_checker',
    domainId,
  });

  const endUser = await request(env.app)
    .post('/api/auth/register')
    .send({ username: 'reader_1', password: 'strongpassword123' });
  const lead1 = await request(env.app)
    .post('/api/auth/login')
    .send({ username: 'lead_1', password: 'strongpassword123' });
  const lead2 = await request(env.app)
    .post('/api/auth/login')
    .send({ username: 'lead_2', password: 'strongpassword123' });
  const chk1 = await request(env.app)
    .post('/api/auth/login')
    .send({ username: 'checker_1', password: 'strongpassword123' });
  const chk2 = await request(env.app)
    .post('/api/auth/login')
    .send({ username: 'checker_2', password: 'strongpassword123' });

  const claimId = crypto.randomUUID();
  env.claims.set(claimId, {
    claimId,
    domainId,
    normalizedText: 'Viral remedy claim awaiting review',
    verdict: 'uncertain',
    summary: null,
    indexed: false,
    createdAt: new Date().toISOString(),
  });

  return {
    ...env,
    claimId,
    checker1Id: checker1.user_id,
    checker2Id: checker2.user_id,
    endUserToken: endUser.body.token,
    lead1Token: lead1.body.token,
    lead2Token: lead2.body.token,
    chk1Token: chk1.body.token,
    chk2Token: chk2.body.token,
  };
}

test('FR-06 stores anonymous feedback without user_id', async () => {
  const { app, claimId, endUserToken, feedbacks } = await seedUsersAndClaim();

  const res = await request(app)
    .post(`/api/claims/${claimId}/feedback`)
    .set('Authorization', `Bearer ${endUserToken}`)
    .send({ rating: 'disputed', note: 'Sources appear outdated.' });

  assert.equal(res.status, 201);
  assert.equal(res.body.feedback.rating, 'disputed');
  assert.equal(feedbacks[0].userId, undefined);

  const bad = await request(app)
    .post(`/api/claims/${claimId}/feedback`)
    .set('Authorization', `Bearer ${endUserToken}`)
    .send({ rating: 'invalid' });
  assert.equal(bad.status, 400);
});

test('FR-07/FR-08 queue hides user identity and blocks competing assignments with 409 Conflict', async () => {
  const {
    app,
    claimId,
    checker1Id,
    checker2Id,
    endUserToken,
    lead1Token,
    lead2Token,
  } = await seedUsersAndClaim();

  // End user cannot access Reviewer Lead queue
  const denied = await request(app)
    .get('/api/reviews/queue')
    .set('Authorization', `Bearer ${endUserToken}`);
  assert.equal(denied.status, 403);

  const queue = await request(app)
    .get('/api/reviews/queue?status=uncertain')
    .set('Authorization', `Bearer ${lead1Token}`);
  assert.equal(queue.status, 200);
  assert.equal(queue.body.items.length, 1);
  assert.equal(queue.body.items[0].userId, undefined);
  assert.equal(queue.body.items[0].username, undefined);

  // Two simultaneous assignment attempts (Step 05 concurrency experiment)
  const [first, second] = await Promise.all([
    request(app)
      .post(`/api/reviews/claims/${claimId}/assign`)
      .set('Authorization', `Bearer ${lead1Token}`)
      .send({ checkerId: checker1Id }),
    request(app)
      .post(`/api/reviews/claims/${claimId}/assign`)
      .set('Authorization', `Bearer ${lead2Token}`)
      .send({ checkerId: checker2Id }),
  ]);

  const statuses = [first.status, second.status].sort();
  assert.deepEqual(statuses, [201, 409]);
});

test('FR-10/FR-11/FR-12/FR-13 full resolution with required citations and status history', async () => {
  const {
    app,
    claimId,
    checker1Id,
    lead1Token,
    chk1Token,
    chk2Token,
    statusHistory,
  } = await seedUsersAndClaim();

  await request(app)
    .post(`/api/reviews/claims/${claimId}/assign`)
    .set('Authorization', `Bearer ${lead1Token}`)
    .send({ checkerId: checker1Id });

  // Unassigned fact-checker cannot resolve
  const forbidden = await request(app)
    .patch(`/api/reviews/claims/${claimId}/resolve`)
    .set('Authorization', `Bearer ${chk2Token}`)
    .send({
      verdict: 'false',
      remarks: 'Unauthorized attempt.',
      citations: [{ url: 'https://example.org', title: 'Study' }],
    });
  assert.equal(forbidden.status, 403);

  // Definite verdict without citations is rejected
  const missingCitation = await request(app)
    .patch(`/api/reviews/claims/${claimId}/resolve`)
    .set('Authorization', `Bearer ${chk1Token}`)
    .send({
      verdict: 'false',
      remarks: 'No evidence.',
      citations: [],
    });
  assert.equal(missingCitation.status, 400);

  // Valid resolution writes verdict, citations, and history
  const resolved = await request(app)
    .patch(`/api/reviews/claims/${claimId}/resolve`)
    .set('Authorization', `Bearer ${chk1Token}`)
    .send({
      verdict: 'false',
      remarks: 'Contradicted by clinical review.',
      citations: [
        { url: 'https://example.org/clinical', title: 'Clinical Review' },
      ],
    });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.verdict, 'false');

  // Reviewer Lead approves for already-checked index
  const approved = await request(app)
    .post(`/api/reviews/claims/${claimId}/approve`)
    .set('Authorization', `Bearer ${lead1Token}`);
  assert.equal(approved.status, 200);
  assert.equal(approved.body.indexed, true);
  assert.equal(statusHistory.length, 3);
});
