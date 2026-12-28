import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { Formats } from './formats.value-object';

describe('Formats', () => {
  test('keeps paper before ebook, once each', () => {
    assert.deepEqual(Formats.fromPrimitives(['ebook', 'paper', 'ebook']).toPrimitives(), [
      'paper',
      'ebook',
    ]);
  });

  test('needs one format at least', () => {
    assert.throws(() => Formats.fromPrimitives([]));
  });

  test('knows only paper and ebook', () => {
    assert.throws(() => Formats.fromPrimitives(['audiobook']));
  });

  test('suggests ebook for an ebook edition and paper for any other', () => {
    assert.deepEqual(Formats.suggestedFor('ebook').toPrimitives(), ['ebook']);
    assert.deepEqual(Formats.suggestedFor('hardcover').toPrimitives(), ['paper']);
    assert.deepEqual(Formats.suggestedFor(undefined).toPrimitives(), ['paper']);
  });

  test('joins the formats of several entries', () => {
    const kept = [Formats.fromPrimitives(['ebook']), Formats.paper()];

    assert.deepEqual(Formats.of(kept), ['paper', 'ebook']);
    assert.deepEqual(Formats.of([]), []);
  });
});
