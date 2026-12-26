import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';

import {
  FakeCatalogRefresher,
  InMemoryAdminLog,
  InMemoryCatalogCuration,
} from '../test-support/fakes';
import { CorrectBookUseCase } from './correct-book.use-case';
import { CorrectEditionUseCase } from './correct-edition.use-case';
import { MergeBooksUseCase } from './merge-books.use-case';
import { RefreshBookUseCase } from './refresh-book.use-case';

const actor = { adminId: 'admin-1', adminName: 'root' };

describe('catalog curation', () => {
  let catalog: InMemoryCatalogCuration;
  let log: InMemoryAdminLog;

  beforeEach(() => {
    catalog = new InMemoryCatalogCuration();
    log = new InMemoryAdminLog();
    catalog.add('dune', 'Dune', ['9788466363402']);
    catalog.add('dune-copy', 'Dune.', ['9780441013593']);
  });

  it('corrects a book with tidy names, keeping the old title in the log', async () => {
    await new CorrectBookUseCase(catalog, log).execute({
      ...actor,
      bookId: 'dune-copy',
      title: '  Dune  ',
      authors: ['Frank  Herbert', ' ', 'Frank Herbert'],
    });

    assert.equal(catalog.books.get('dune-copy')?.title, 'Dune');
    assert.deepEqual(catalog.books.get('dune-copy')?.authors, ['Frank Herbert']);
    assert.deepEqual(
      log.entries.map(({ action, targetName, detail }) => ({ action, targetName, detail })),
      [{ action: 'correct-book', targetName: 'Dune', detail: 'Dune.' }],
    );
  });

  it('refuses a book without a title or authors, and one outside the common catalog', async () => {
    const correct = new CorrectBookUseCase(catalog, log);

    await assert.rejects(
      correct.execute({ ...actor, bookId: 'dune', title: ' ', authors: ['A'] }),
      DomainException,
    );
    await assert.rejects(
      correct.execute({ ...actor, bookId: 'dune', title: 'Dune', authors: [' '] }),
      DomainException,
    );
    await assert.rejects(
      correct.execute({ ...actor, bookId: 'mine', title: 'Dune', authors: ['A'] }),
      NotFoundException,
    );
  });

  it('corrects an edition, leaving out what is blank', async () => {
    await new CorrectEditionUseCase(catalog, log).execute({
      ...actor,
      isbn: '9788466363402',
      title: 'Dune',
      subtitle: '  ',
      publisher: 'Debolsillo',
      publishedYear: 2019,
      language: 'ES',
    });

    assert.deepEqual(catalog.books.get('dune')?.editions[0], {
      isbn: '9788466363402',
      title: 'Dune',
      subtitle: null,
      publisher: 'Debolsillo',
      publishedYear: 2019,
      language: 'es',
      coverUrl: null,
      isCoverBorrowed: false,
      isCoverChosen: false,
      ownerCount: 0,
    });
    assert.equal(log.entries[0]?.detail, 'ISBN 9788466363402');
    await assert.rejects(
      new CorrectEditionUseCase(catalog, log).execute({ ...actor, isbn: '1', title: 'X' }),
      NotFoundException,
    );
  });

  it('merges a duplicate into the book that stays, and never a book into itself', async () => {
    const merge = new MergeBooksUseCase(catalog, log);

    await assert.rejects(
      merge.execute({ ...actor, keptBookId: 'dune', goneBookId: 'dune' }),
      DomainException,
    );
    await merge.execute({ ...actor, keptBookId: 'dune', goneBookId: 'dune-copy' });
    await assert.rejects(
      merge.execute({ ...actor, keptBookId: 'dune', goneBookId: 'dune-copy' }),
      NotFoundException,
    );

    assert.deepEqual(catalog.merges, [['dune', 'dune-copy']]);
    assert.equal(catalog.books.get('dune')?.editions.length, 2);
    assert.deepEqual(
      log.entries.map(({ action, targetName, detail }) => ({ action, targetName, detail })),
      [{ action: 'merge-books', targetName: 'Dune', detail: 'Dune. (Someone)' }],
    );
  });

  it('asks the sources again about a book of the common catalog, and tells it in the log', async () => {
    const refresher = new FakeCatalogRefresher();
    refresher.result = {
      descriptions: [{ source: 'wikipedia', language: 'es' }],
      editionCount: 1,
    };

    assert.deepEqual(
      await new RefreshBookUseCase(catalog, refresher, log).execute({ ...actor, bookId: 'dune' }),
      refresher.result,
    );
    assert.deepEqual(refresher.refreshed, [['dune', 'admin-1']]);
    assert.deepEqual(
      log.entries.map(({ action, targetName }) => ({ action, targetName })),
      [{ action: 'refresh-book', targetName: 'Dune' }],
    );
  });

  it('refreshes neither books outside the common catalog nor books added by hand', async () => {
    const refresher = new FakeCatalogRefresher();
    const refresh = new RefreshBookUseCase(catalog, refresher, log);
    const dune = catalog.books.get('dune');
    if (dune) {
      catalog.books.set('dune', { ...dune, isFromOpenLibrary: false });
    }

    await assert.rejects(refresh.execute({ ...actor, bookId: 'mine' }), NotFoundException);
    await assert.rejects(refresh.execute({ ...actor, bookId: 'dune' }), NotFoundException);
    assert.deepEqual(refresher.refreshed, []);
  });

  it('leaves nothing in the log when the sources do not answer', async () => {
    const refresher = new FakeCatalogRefresher();
    refresher.error = new Error('down');

    await assert.rejects(
      new RefreshBookUseCase(catalog, refresher, log).execute({ ...actor, bookId: 'dune' }),
    );
    assert.deepEqual(log.entries, []);
  });
});
