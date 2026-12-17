import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../api/get-json';
import { getLookupProblem } from './lookup-problem';

test('tells apart a book nobody knows from a provider that is failing', () => {
  assert.equal(getLookupProblem(new ApiError(404)), 'notFound');
  assert.equal(getLookupProblem(new ApiError(503)), 'unavailable');
  assert.equal(getLookupProblem(new ApiError(500)), 'unexpected');
  assert.equal(getLookupProblem(new TypeError('Failed to fetch')), 'unexpected');
});
