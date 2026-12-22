import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TFunction } from 'i18next';

import { describeWish } from './describe-wish';

const t = ((key: string, values?: object) =>
  values ? `${key} ${JSON.stringify(values)}` : key) as unknown as TFunction;

test('tells which edition is wanted', () => {
  assert.equal(describeWish({}, t), 'shelf.anyEdition');
  assert.equal(
    describeWish({ isbn: '1', publisher: 'Debolsillo', publishedYear: 2019 }, t),
    'shelf.onlyEdition {"edition":"Debolsillo, 2019"}',
  );
  assert.equal(
    describeWish({ isbn: '1', publishedYear: 2019 }, t),
    'shelf.onlyEdition {"edition":"2019"}',
  );
  assert.equal(describeWish({ isbn: '978' }, t), 'shelf.onlyIsbn {"isbn":"978"}');
});
