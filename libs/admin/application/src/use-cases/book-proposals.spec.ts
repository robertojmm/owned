import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { ConflictException, NotFoundException } from '@owned/domain-driven-design-application';
import { RecordingNotifier } from '@owned/notifications-application';

import { CheckSharingQuery } from '../queries/check-sharing.query';
import { ListSuggestionsQuery } from '../queries/list-suggestions.query';
import {
  FixedClock,
  InMemoryAdminLog,
  InMemoryCatalogCuration,
  InMemoryCatalogSuggestions,
} from '../test-support/fakes';
import { AcceptSuggestionUseCase } from './accept-suggestion.use-case';
import { ProposeBookUseCase } from './propose-book.use-case';
import { RejectSuggestionUseCase } from './reject-suggestion.use-case';

const reviewer = { adminId: 'rev-1', adminName: 'lola' };
const ISBN = '9788412345678';

describe('book proposals', () => {
  let clock: FixedClock;
  let catalog: InMemoryCatalogCuration;
  let suggestions: InMemoryCatalogSuggestions;
  let log: InMemoryAdminLog;
  let notifier: RecordingNotifier;
  let propose: ProposeBookUseCase;

  beforeEach(() => {
    clock = new FixedClock();
    catalog = new InMemoryCatalogCuration();
    suggestions = new InMemoryCatalogSuggestions(clock);
    log = new InMemoryAdminLog();
    notifier = new RecordingNotifier();
    catalog.addPrivate('ana', 'tales', 'Cuentos del sur', [ISBN]);
    catalog.add('dune', 'Dune', ['9788466363402']);
    propose = new ProposeBookUseCase(suggestions, catalog, notifier);
  });

  const accept = () => new AcceptSuggestionUseCase(suggestions, catalog, log, notifier, clock);

  it('takes a book added by hand to the reviewers', async () => {
    const { id } = await propose.execute({ userId: 'ana', bookId: 'tales', comment: ' Mío ' });

    const [stored] = suggestions.stored;
    assert.equal(stored?.id, id);
    assert.equal(stored?.kind, 'share');
    assert.equal(stored?.comment, 'Mío');
    assert.deepEqual(notifier.notices, ['suggested']);

    const { items } = await new ListSuggestionsQuery(suggestions, catalog).execute({});
    assert.equal(items[0]?.kind, 'share');
    assert.deepEqual(items[0]?.book?.current, { title: 'Cuentos del sur', authors: ['Someone'] });
    assert.equal(items[0]?.editions?.[0]?.isbn, ISBN);
    assert.deepEqual(
      items[0]?.duplicates?.map(({ bookId }) => bookId),
      ['dune'],
    );
    assert.deepEqual(catalog.searches, ['cuentos del sur', 'someone']);
  });

  it('is only for the books of the reader, not yet in the common catalog', async () => {
    await assert.rejects(propose.execute({ userId: 'eva', bookId: 'tales' }), NotFoundException);
    await assert.rejects(propose.execute({ userId: 'ana', bookId: 'dune' }), NotFoundException);

    catalog.add('other', 'Cuentos', [ISBN]);
    await assert.rejects(propose.execute({ userId: 'ana', bookId: 'tales' }), ConflictException);
    assert.deepEqual(
      (await new CheckSharingQuery(catalog).execute({ userId: 'ana', bookId: 'tales' }))
        .alreadyCommon,
      [{ isbn: ISBN, bookId: 'other', bookTitle: 'Cuentos' }],
    );
  });

  it('shares it as it came, or with the corrections of the reviewer', async () => {
    const first = await propose.execute({ userId: 'ana', bookId: 'tales' });
    await accept().execute({ ...reviewer, suggestionId: first.id });

    assert.equal((await catalog.find('tales'))?.title, 'Cuentos del sur');
    assert.equal(await catalog.findPrivate('tales', 'ana'), undefined);
    assert.equal(log.entries[0]?.action, 'share-book');
    assert.deepEqual(notifier.notices.at(-1), 'share accepted>ana');

    catalog.addPrivate('ana', 'poems', 'Poemas', ['9788400000001']);
    const second = await propose.execute({ userId: 'ana', bookId: 'poems' });
    await accept().execute({
      ...reviewer,
      suggestionId: second.id,
      book: { title: 'Poemas', authors: ['Ana Pérez'] },
      editions: [{ isbn: '9788400000001', title: 'Poemas', publisher: 'Pre-Textos' }],
    });

    const shared = await catalog.find('poems');
    assert.deepEqual(shared?.authors, ['Ana Pérez']);
    assert.equal(shared?.editions[0]?.publisher, 'Pre-Textos');
    assert.equal(notifier.notices.at(-1), 'share edited>ana');
  });

  it('refuses to share once the common catalog has one of its editions', async () => {
    const { id } = await propose.execute({ userId: 'ana', bookId: 'tales' });
    catalog.add('other', 'Cuentos', [ISBN]);

    await assert.rejects(accept().execute({ ...reviewer, suggestionId: id }), ConflictException);
    assert.ok(await catalog.findPrivate('tales', 'ana'));
  });

  it('tells the reader when it is turned down', async () => {
    const { id } = await propose.execute({ userId: 'ana', bookId: 'tales' });
    await new RejectSuggestionUseCase(suggestions, log, notifier, clock).execute({
      ...reviewer,
      suggestionId: id,
      reason: 'Ya existe',
    });

    assert.equal(notifier.notices.at(-1), 'share rejected>ana');
    assert.ok(await catalog.findPrivate('tales', 'ana'));
  });
});
