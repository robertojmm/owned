import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';

import { NotACoverLenderException } from '../exceptions/not-a-cover-lender.exception';
import { ListCoverChoicesQuery } from '../queries/list-cover-choices.query';
import { SearchCatalogQuery } from '../queries/search-catalog.query';
import {
  FakeCatalogRefresher,
  FixedClock,
  InMemoryAdminLog,
  InMemoryCatalogCuration,
} from '../test-support/fakes';
import { ChooseCoverUseCase } from './choose-cover.use-case';
import { RestoreCoverUseCase } from './restore-cover.use-case';

const actor = { adminId: 'admin-1', adminName: 'root' };
const SPANISH = '9788466363402';
const OLD_SPANISH = '9788497596671';
const ENGLISH = '9780441013593';
const FRENCH = '9782266320481';
const cover = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg`;

describe('choosing covers', () => {
  let catalog: InMemoryCatalogCuration;
  let refresher: FakeCatalogRefresher;
  let log: InMemoryAdminLog;
  let choose: ChooseCoverUseCase;
  let restore: RestoreCoverUseCase;
  let list: ListCoverChoicesQuery;

  const coverOf = (isbn: string) => {
    const edition = catalog.books.get('dune')?.editions.find(found => found.isbn === isbn);
    return [edition?.coverUrl, edition?.isCoverBorrowed, edition?.isCoverChosen];
  };

  beforeEach(() => {
    catalog = new InMemoryCatalogCuration();
    refresher = new FakeCatalogRefresher();
    log = new InMemoryAdminLog();
    choose = new ChooseCoverUseCase(catalog, log, new FixedClock());
    restore = new RestoreCoverUseCase(catalog, log);
    list = new ListCoverChoicesQuery(catalog, refresher);

    catalog.add('dune', 'Dune', [SPANISH, OLD_SPANISH, ENGLISH, FRENCH]);
    catalog.setCover(SPANISH, cover(1), { language: 'es', publishedYear: 2021 });
    catalog.setCover(OLD_SPANISH, cover(2), { language: 'es', publishedYear: 2003 });
    catalog.setCover(ENGLISH, cover(3), { language: 'en', publishedYear: 2010 });
    catalog.setCover(FRENCH, cover(1), {
      language: 'fr',
      publishedYear: 2020,
      isCoverBorrowed: true,
    });
  });

  it('offers the own covers of the other editions, first those in its language', async () => {
    const choices = await list.execute({ isbn: OLD_SPANISH, adminId: 'admin-1' });

    assert.deepEqual(
      choices.lenders.map(({ isbn, coverUrl }) => [isbn, coverUrl]),
      [
        [SPANISH, cover(1)],
        [ENGLISH, cover(3)],
      ],
    );
    assert.equal(choices.coverUrl, cover(2));
    assert.equal(choices.isCoverChosen, false);
    assert.deepEqual(refresher.listed, [['dune', 'admin-1']]);
  });

  it('chooses the cover of another edition, even over one of its own, and logs it', async () => {
    await choose.execute({ ...actor, isbn: OLD_SPANISH, lenderIsbn: ENGLISH });

    assert.deepEqual(coverOf(OLD_SPANISH), [cover(3), true, true]);
    assert.deepEqual(
      log.entries.map(({ action, targetName, detail }) => ({ action, targetName, detail })),
      [{ action: 'choose-cover', targetName: 'Dune', detail: `ISBN ${OLD_SPANISH} ← ${ENGLISH}` }],
    );
  });

  it('goes back to the cover it had before the first choice', async () => {
    await choose.execute({ ...actor, isbn: OLD_SPANISH, lenderIsbn: ENGLISH });
    await choose.execute({ ...actor, isbn: OLD_SPANISH, lenderIsbn: SPANISH });

    await restore.execute({ ...actor, isbn: OLD_SPANISH });

    assert.deepEqual(coverOf(OLD_SPANISH), [cover(2), false, false]);
    assert.deepEqual(
      log.entries.map(({ action }) => action),
      ['choose-cover', 'choose-cover', 'restore-cover'],
    );
  });

  it('logs nothing when there was no choice to undo', async () => {
    await restore.execute({ ...actor, isbn: OLD_SPANISH });

    assert.deepEqual(log.entries, []);
  });

  it('still lends the own cover of an edition that took another one', async () => {
    await choose.execute({ ...actor, isbn: ENGLISH, lenderIsbn: SPANISH });

    const choices = await list.execute({ isbn: OLD_SPANISH, adminId: 'admin-1' });

    assert.ok(choices.lenders.some(({ coverUrl }) => coverUrl === cover(3)));
  });

  it('refuses a lender without a cover of its own, and editions outside the catalog', async () => {
    await assert.rejects(
      choose.execute({ ...actor, isbn: SPANISH, lenderIsbn: FRENCH }),
      NotACoverLenderException,
    );
    await assert.rejects(
      choose.execute({ ...actor, isbn: SPANISH, lenderIsbn: SPANISH }),
      NotACoverLenderException,
    );
    await assert.rejects(
      choose.execute({ ...actor, isbn: '9780000000002', lenderIsbn: SPANISH }),
      NotFoundException,
    );
    await assert.rejects(
      list.execute({ isbn: '9780000000002', adminId: 'admin-1' }),
      NotFoundException,
    );
    await assert.rejects(restore.execute({ ...actor, isbn: '9780000000002' }), NotFoundException);
    assert.deepEqual(log.entries, []);
  });

  it('passes on the cover filter of the search', async () => {
    await new SearchCatalogQuery(catalog).execute({ cover: 'missing' });

    assert.deepEqual(catalog.coverFilters, ['missing']);
  });
});
