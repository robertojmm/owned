import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CoverNotFoundException } from '../exceptions/cover-not-found.exception';
import { FakeCoverImages } from '../test-support/fakes';
import { GetCoverQuery } from './get-cover.query';

const IMAGE = { contentType: 'image/jpeg', bytes: new Uint8Array([1, 2, 3]) };

test('gives the image of a known cover', async () => {
  const covers = new FakeCoverImages();
  covers.images.set(8231994, IMAGE);

  assert.deepEqual(await new GetCoverQuery(covers).execute({ coverId: '8231994' }), IMAGE);
});

test('a cover that does not exist, or could not, is not found', async () => {
  const covers = new FakeCoverImages();
  const query = new GetCoverQuery(covers);

  for (const coverId of ['8231994', '0', '-1', '12.5', '1e5', '1234567890123', '']) {
    await assert.rejects(query.execute({ coverId }), CoverNotFoundException, coverId);
  }
  assert.deepEqual(covers.asked, [8231994]);
});
