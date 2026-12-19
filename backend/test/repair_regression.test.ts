import assert from 'node:assert/strict';
import test from 'node:test';
import { Hono } from 'hono';
import { checkinsRouter, isPositiveIntegerParam } from '../src/routes/checkins.ts';
import { placesRouter } from '../src/routes/places.ts';
import { bookmarksRouter } from '../src/routes/bookmarks.ts';

test('check-in place lookup accepts positive integer IDs and rejects invalid IDs', async () => {
  const app = new Hono();
  app.route('/api/checkins', checkinsRouter);

  assert.equal(isPositiveIntegerParam('123'), true);

  for (const id of ['', 'abc', '1.5', '-1', '1e3']) {
    assert.equal(isPositiveIntegerParam(id), false, id);
  }
});

test('places reject invalid enum filters and numeric-like detail IDs', async () => {
  const app = new Hono();
  app.route('/api/places', placesRouter);

  assert.equal((await app.request('/api/places?category=Unknown')).status, 400);
  assert.equal((await app.request('/api/places?mood=Unknown')).status, 400);
  assert.equal((await app.request('/api/places/1.5')).status, 400);
  assert.equal((await app.request('/api/places/-1')).status, 400);
  assert.equal((await app.request('/api/places/1e3')).status, 400);
});

test('bookmark status rejects malformed place IDs', async () => {
  const app = new Hono();
  app.route('/api/bookmarks', bookmarksRouter);

  for (const id of ['abc', '1.5', '-1', '1e3']) {
    const response = await app.request(`/api/bookmarks/user/check/${id}`);
    assert.equal(response.status, 400, id);
  }
});
