import assert from 'node:assert/strict';
import { test } from 'node:test';

import { REDACTED, redactHeaders, redactRequest } from './log-redaction.js';

test('keeps only the headers known to be harmless', () => {
  const headers = redactHeaders({
    'User-Agent': 'Edge',
    cookie: 'session=secret',
    'x-vercel-oidc-token': 'token',
    'x-forwarded-for': '1.2.3.4',
  });

  assert.deepEqual(headers, {
    'User-Agent': 'Edge',
    cookie: REDACTED,
    'x-vercel-oidc-token': REDACTED,
    'x-forwarded-for': REDACTED,
  });
});

test('hides the links of shared wish lists, which let anyone see them', () => {
  const request = redactRequest({
    id: 1,
    method: 'GET',
    url: '/api/v1/shared-wish-lists/QxJYpD0uXNxHQ0RNkmdwXa?x=1',
    params: { splat: ['v1', 'shared-wish-lists', 'QxJYpD0uXNxHQ0RNkmdwXa'] },
    headers: { referer: 'https://owned.example/w/QxJYpD0uXNxHQ0RNkmdwXa', cookie: 'secret' },
    remoteAddress: '1.2.3.4',
  });

  assert.deepEqual(request, {
    id: 1,
    method: 'GET',
    url: `/api/v1/shared-wish-lists/${REDACTED}?x=1`,
    params: REDACTED,
    headers: { referer: `https://owned.example/w/${REDACTED}`, cookie: REDACTED },
    remoteAddress: REDACTED,
  });
});

test('hides the invitations in the page a request comes from', () => {
  const request = redactRequest({
    url: '/api/v1/invitations/check',
    params: { splat: ['v1', 'invitations', 'check'] },
    headers: { referer: 'https://owned.example/invite/Qx-JYpD0uXNxHQ0RNkmdwXa_7c2LbV9e' },
  });

  assert.equal(request.url, '/api/v1/invitations/check');
  assert.deepEqual(request.headers, { referer: `https://owned.example/invite/${REDACTED}` });
});

test('keeps the rest of the requests as they come', () => {
  const params = { splat: ['v1', 'collection', 'wanted-books'] };
  const request = redactRequest({
    url: '/api/v1/collection/wanted-books',
    params,
    headers: { referer: 'https://owned.example/wanted' },
  });

  assert.equal(request.url, '/api/v1/collection/wanted-books');
  assert.equal(request.params, params);
  assert.deepEqual(request.headers, { referer: 'https://owned.example/wanted' });
});
