import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException } from '@owned/domain-driven-design-domain';
import { BookId, Isbn } from '@owned/shared-kernel';

import { Edition } from './edition.entity';

const ISBN = Isbn.fromString('9788468471525');
const BOOK_ID = BookId.generate();

describe('Edition', () => {
  test('cleans up its details', () => {
    const edition = new Edition(ISBN, BOOK_ID, {
      title: ' One Piece  nº 01 ',
      subtitle: 'Amanecer de una aventura ',
      publisher: ' Planeta DeAgostini',
      publishedYear: 2012,
      language: 'ES',
      coverUrl: 'https://example.com/cover.jpg',
    });

    assert.equal(edition.title, 'One Piece nº 01');
    assert.equal(edition.subtitle, 'Amanecer de una aventura');
    assert.equal(edition.publisher, 'Planeta DeAgostini');
    assert.equal(edition.publishedYear, 2012);
    assert.equal(edition.language, 'es');
    assert.equal(edition.coverUrl, 'https://example.com/cover.jpg');
  });

  test('only needs a title, taking blank details as unknown', () => {
    const edition = new Edition(ISBN, BOOK_ID, { title: 'It', subtitle: '', publisher: '  ' });

    assert.equal(edition.subtitle, undefined);
    assert.equal(edition.publisher, undefined);
    assert.equal(edition.publishedYear, undefined);
    assert.equal(edition.language, undefined);
    assert.equal(edition.coverUrl, undefined);
    assert.throws(() => new Edition(ISBN, BOOK_ID, { title: ' ' }), InvariantViolationException);
  });

  test('rejects a year that is not a whole number', () => {
    for (const publishedYear of [Number.NaN, 2012.5]) {
      assert.throws(
        () => new Edition(ISBN, BOOK_ID, { title: 'It', publishedYear }),
        InvariantViolationException,
      );
    }
  });

  test('is told apart by its ISBN', () => {
    const edition = new Edition(ISBN, BOOK_ID, { title: 'It' });

    assert.equal(edition.isbn, ISBN);
    assert.ok(
      edition.isEqualTo(
        new Edition(Isbn.fromString('84-684-7152-6'), BOOK_ID, { title: 'It (bolsillo)' }),
      ),
    );
    assert.ok(
      !edition.isEqualTo(new Edition(Isbn.fromString('9788491677161'), BOOK_ID, { title: 'It' })),
    );
  });
});
