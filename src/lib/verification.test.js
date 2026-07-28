import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import { app } from '../../server.js';
import { evaluateReport } from './verification.js';

const testServer = http.createServer(app);
await new Promise((resolve) => testServer.listen(0, resolve));
const { port } = testServer.address();
process.env.VERIFICATION_API_URL = `http://127.0.0.1:${port}/api/verify-report`;
process.on('exit', () => testServer.close());

test('verifies strong civic evidence and awards higher rewards', async () => {
  const result = await evaluateReport({
    category: 'traffic',
    title: 'Helmet violation at the junction',
    severity: 'High',
    image: 'data:image/jpeg;base64,abc123'
  });

  assert.equal(result.status, 'Verified');
  assert.ok(result.confidence >= 84);
  assert.ok(result.reward >= 28);
  assert.equal(result.approved, true);
});

test('declines uploads when the title and image context do not match', async () => {
  const result = await evaluateReport({
    category: 'garbage',
    title: 'Pothole near the school gate',
    severity: 'Medium',
    image: 'data:image/jpeg;base64,abc123'
  });

  assert.equal(result.status, 'Declined');
  assert.equal(result.approved, false);
  assert.ok(result.reward === 0);
});

test('declines uploads when the image is missing or too weak', async () => {
  const result = await evaluateReport({
    category: 'garbage',
    title: 'Garbage pile outside the market',
    severity: 'Low',
    image: ''
  });

  assert.equal(result.status, 'Declined');
  assert.equal(result.approved, false);
  assert.ok(result.confidence < 84);
});

test('rejects unrelated screenshot or game uploads', async () => {
  const result = await evaluateReport({
    category: 'pothole',
    title: 'Dino Game screenshot from Chrome',
    severity: 'Low',
    image: 'data:image/png;base64,abc123'
  });

  assert.equal(result.status, 'Declined');
  assert.equal(result.approved, false);
  assert.equal(result.reward, 0);
  assert.ok(result.reason.includes('unrelated content') || result.reason.includes('not a valid civic issue'));
});
