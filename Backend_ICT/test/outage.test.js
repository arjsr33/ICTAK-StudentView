const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

// This file runs in its own test process. Never fall back to a configured database.
process.env.MONGODB_URL = '';
process.env.JWT_SECRET = crypto.randomUUID();
process.env.SMTP_URL = '';
process.env.GMAIL_APP_PASSWORD = '';
process.env.NODE_ENV = 'test';
const app = require('../app');

test('a database outage preserves anonymous access and keeps private records closed', async (t) => {
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port + '/api';
  const post = { method: 'POST', headers: { 'X-ICTAK-Request': 'portal' } };
  const health = await fetch(base + '/health');
  assert.equal(health.status, 503);
  assert.deepEqual(await health.json(), { ready: false });
  const session = await fetch(base + '/auth/session');
  assert.equal(session.status, 200);
  assert.equal(await session.json(), null);
  assert.equal((await fetch(base + '/staff')).status, 401);
  assert.equal((await fetch(base + '/students/me')).status, 401);
  assert.equal((await fetch(base + '/auth/logout', post)).status, 204);
  assert.equal((await fetch(base + '/auth/login', post)).status, 503);
  assert.equal((await fetch(base + '/contact', post)).status, 503);
});
