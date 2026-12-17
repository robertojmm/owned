import assert from 'node:assert/strict';
import { test } from 'node:test';

import { type ManualBookField, parseManualBook } from './parse-manual-book';

const parse = (fields: Partial<Record<ManualBookField, string>>) => {
  const form: Partial<Record<ManualBookField, string>> = {
    title: 'El talismán',
    authors: 'Stephen King',
    ...fields,
  };

  return parseManualBook(field => form[field] ?? '');
};

test('takes several authors and any way to write the ISBN', () => {
  assert.deepEqual(
    parse({
      title: ' El talismán ',
      authors: 'Stephen King, Peter Straub,',
      isbn: '84-663-4534-5',
      publisher: ' Planeta ',
      publishedYear: '1985',
    }),
    {
      book: {
        title: 'El talismán',
        authors: ['Stephen King', 'Peter Straub'],
        edition: { isbn: '9788466345347', publisher: 'Planeta', publishedYear: 1985 },
      },
    },
  );
});

test('leaves out the details of the edition when there is no ISBN', () => {
  assert.deepEqual(parse({ publisher: 'Planeta', publishedYear: 'old' }), {
    book: { title: 'El talismán', authors: ['Stephen King'] },
  });
});

test('tells what is wrong', () => {
  assert.deepEqual(parse({ title: ' ' }), { error: 'noTitle' });
  assert.deepEqual(parse({ authors: ' , ' }), { error: 'noAuthors' });
  assert.deepEqual(parse({ authors: 'x,'.repeat(21) }), { error: 'tooManyAuthors' });
  assert.deepEqual(parse({ isbn: '9788466345348' }), { error: 'wrongIsbn' });

  for (const publishedYear of ['85', '19850', '1985.5', 'old']) {
    assert.deepEqual(parse({ isbn: '9788466345347', publishedYear }), { error: 'wrongYear' });
  }
});
