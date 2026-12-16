import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvariantViolationException } from '@owned/domain-driven-design-domain';
import { BookId } from '@owned/shared-kernel';

import { Book } from './book.entity';

describe('Book', () => {
  test('cleans up its title and authors', () => {
    const book = new Book(BookId.generate(), {
      title: '  Cien   an\u0303os de\nsoledad ',
      authors: [' Gabriel Garci\u0301a  Márquez', '', '  ', 'Gabriel García Márquez'],
    });

    assert.equal(book.title, 'Cien años de soledad');
    assert.deepEqual(book.authors, ['Gabriel García Márquez']);
  });

  test('keeps its authors in order', () => {
    const authors = ['Neil Gaiman', 'Terry Pratchett'];

    assert.deepEqual(
      new Book(BookId.generate(), { title: 'Buenos presagios', authors }).authors,
      authors,
    );
  });

  test('may have no known authors', () => {
    assert.deepEqual(new Book(BookId.generate(), { title: 'Lazarillo de Tormes' }).authors, []);
  });

  test('needs a title', () => {
    for (const title of ['', '  ']) {
      assert.throws(() => new Book(BookId.generate(), { title }), InvariantViolationException);
    }
  });

  test('is told apart by its id, not by its title', () => {
    const id = BookId.generate();
    const book = new Book(id, { title: 'It' });

    assert.ok(book.isEqualTo(new Book(id, { title: 'Eso' })));
    assert.ok(!book.isEqualTo(new Book(BookId.generate(), { title: 'It' })));
  });
});
