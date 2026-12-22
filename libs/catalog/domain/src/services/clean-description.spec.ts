import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cleanDescription } from './clean-description';

test('keeps the text of a synopsis, without its marks', () => {
  assert.equal(
    cleanDescription(
      '**Book Two in the Dune Chronicles**\r\n\r\nDune Messiah   continues the story\r\nof Paul Atreides.\r\n\r\n----------\r\n**Also contained in:**\r\n[Dune Chronicles](https://openlibrary.org/works/OL1W)',
    ),
    'Book Two in the Dune Chronicles\n\nDune Messiah continues the story of Paul Atreides.',
  );
});

test('leaves out where it was copied from', () => {
  assert.equal(
    cleanDescription(
      'A clown that is a [monster][1] ([source][2])\n\n\n  [1]: https://example.org/it\n  [2]: https://example.org/source',
    ),
    'A clown that is a monster',
  );
});

test('leaves out links and tags, but not their text', () => {
  assert.equal(
    cleanDescription('<p>Una novela de <i>Stephen King</i>.</p> Ver [la web](https://e.org).'),
    'Una novela de Stephen King. Ver la web.',
  );
});

test('has nothing to say when there is no text', () => {
  for (const text of [undefined, '', '  \r\n ', '**  **', '----\nonly after the line']) {
    assert.equal(cleanDescription(text), undefined, JSON.stringify(text));
  }
});

test('cuts very long texts between words', () => {
  const description = cleanDescription('palabra '.repeat(2_000)) ?? '';

  assert.ok(description.length <= 5_001);
  assert.ok(description.endsWith('palabra…'));
});
