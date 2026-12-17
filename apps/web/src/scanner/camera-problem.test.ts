import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getCameraProblem } from './camera-problem';

test('tells why the camera does not work', () => {
  assert.equal(getCameraProblem(new DOMException('', 'NotAllowedError')), 'denied');
  assert.equal(getCameraProblem(new DOMException('', 'NotFoundError')), 'noCamera');
  assert.equal(getCameraProblem(new DOMException('', 'NotReadableError')), 'busy');
  assert.equal(getCameraProblem(new TypeError('something else')), 'unexpected');
  assert.equal(getCameraProblem('not an error'), 'unexpected');
});
