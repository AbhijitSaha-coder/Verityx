import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from './app.js';

test('GET /api/health returns 200 ok', async () => {
  const app = createApp();
  const res = await request(app).get('/api/health');

  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok', service: 'verityx-backend' });
});
