import assert from 'node:assert/strict';
import { test } from 'node:test';

import { REDACTED, redactHeaders } from './log-redaction.js';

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
