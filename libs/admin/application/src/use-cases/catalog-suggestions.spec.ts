import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { ConflictException, NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import { RecordingNotifier } from '@owned/notifications-application';

import { ListMySuggestionsQuery } from '../queries/list-my-suggestions.query';
import { ListSuggestionsQuery } from '../queries/list-suggestions.query';
import {
  FixedClock,
  InMemoryAdminLog,
  InMemoryCatalogCuration,
  InMemoryCatalogSuggestions,
} from '../test-support/fakes';
import { AcceptSuggestionUseCase } from './accept-suggestion.use-case';
import { ForgetResolvedSuggestionsUseCase } from './forget-resolved-suggestions.use-case';
import { RejectSuggestionUseCase } from './reject-suggestion.use-case';
import { MAX_PENDING_SUGGESTIONS, SuggestChangeUseCase } from './suggest-change.use-case';
import { WithdrawSuggestionUseCase } from './withdraw-suggestion.use-case';

const reviewer = { adminId: 'rev-1', adminName: 'lola' };
const ISBN = '9788466363402';

describe('catalog suggestions', () => {
  let clock: FixedClock;
  let catalog: InMemoryCatalogCuration;
  let suggestions: InMemoryCatalogSuggestions;
  let log: InMemoryAdminLog;
  let notifier: RecordingNotifier;
  let suggest: SuggestChangeUseCase;

  beforeEach(() => {
    clock = new FixedClock();
    catalog = new InMemoryCatalogCuration();
    suggestions = new InMemoryCatalogSuggestions(clock);
    log = new InMemoryAdminLog();
    notifier = new RecordingNotifier();
    catalog.add('dune', 'Dune', [ISBN]);
    suggest = new SuggestChangeUseCase(suggestions, catalog, notifier);
  });

  const accept = () => new AcceptSuggestionUseCase(suggestions, catalog, log, notifier, clock);

  it('keeps only what changes, with the values it had, and tells the curators', async () => {
    await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      isbn: ISBN,
      book: { title: 'Dune', authors: ['Frank Herbert'] },
      edition: { title: 'Dune', publisher: ' Debolsillo ', publishedYear: 2019 },
      comment: '  Lo pone en la portada ',
    });

    const [stored] = suggestions.stored;
    assert.deepEqual(stored?.changes, {
      book: { authors: ['Frank Herbert'] },
      edition: { publisher: 'Debolsillo', publishedYear: 2019 },
    });
    assert.deepEqual(stored?.before, {
      book: { authors: ['Someone'] },
      edition: { publisher: null, publishedYear: null },
    });
    assert.equal(stored?.comment, 'Lo pone en la portada');
    assert.deepEqual(notifier.notices, ['suggested']);
  });

  it('refuses one that changes nothing, a blank title and a book outside the catalog', async () => {
    await assert.rejects(
      suggest.execute({
        userId: 'ana',
        bookId: 'dune',
        book: { title: 'Dune', authors: ['Someone'] },
      }),
      DomainException,
    );
    await assert.rejects(
      suggest.execute({ userId: 'ana', bookId: 'dune', book: { title: ' ', authors: ['A'] } }),
      DomainException,
    );
    await assert.rejects(
      suggest.execute({ userId: 'ana', bookId: 'mine', book: { title: 'X', authors: ['A'] } }),
      NotFoundException,
    );
    await assert.rejects(
      suggest.execute({
        userId: 'ana',
        bookId: 'dune',
        isbn: '9780000000000',
        edition: { title: 'X' },
      }),
      NotFoundException,
    );
  });

  it('replaces the open suggestion of a reader on the same book, up to a limit', async () => {
    const first = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });
    const second = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Dune!', authors: ['Someone'] },
    });

    assert.equal(first.id, second.id);
    assert.equal(suggestions.stored.length, 1);

    for (let i = 0; i < MAX_PENDING_SUGGESTIONS; i++) {
      catalog.add(`book-${i}`, 'Book');
    }
    for (let i = 1; i < MAX_PENDING_SUGGESTIONS; i++) {
      await suggest.execute({
        userId: 'ana',
        bookId: `book-${i}`,
        book: { title: 'Libro', authors: ['A'] },
      });
    }
    await assert.rejects(
      suggest.execute({
        userId: 'ana',
        bookId: 'book-0',
        book: { title: 'Libro', authors: ['A'] },
      }),
      ConflictException,
    );
    await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });
  });

  it('accepts a suggestion as it came, logs it and tells its author', async () => {
    const { id } = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      isbn: ISBN,
      edition: { title: 'Dune', subtitle: 'Edición de lujo' },
    });

    await accept().execute({ ...reviewer, suggestionId: id });

    assert.equal(catalog.books.get('dune')?.editions[0]?.subtitle, 'Edición de lujo');
    assert.equal(catalog.books.get('dune')?.title, 'Dune');
    assert.equal(suggestions.stored[0]?.resolution?.outcome, 'accepted');
    assert.equal(log.entries[0]?.action, 'accept-suggestion');
    assert.deepEqual(notifier.notices, ['suggested', 'suggestion accepted>ana']);
    await assert.rejects(accept().execute({ ...reviewer, suggestionId: id }), NotFoundException);
  });

  it('accepts a suggestion with the changes of the reviewer', async () => {
    const { id } = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Dune', authors: ['F. Herbert'] },
    });

    await accept().execute({
      ...reviewer,
      suggestionId: id,
      book: { title: 'Dune', authors: ['Frank Herbert'] },
    });

    assert.deepEqual(catalog.books.get('dune')?.authors, ['Frank Herbert']);
    assert.equal(suggestions.stored[0]?.resolution?.outcome, 'edited');
    assert.deepEqual(notifier.notices.at(-1), 'suggestion edited>ana');
  });

  it('rejects a suggestion with a reason, leaving the book as it was', async () => {
    const { id } = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });

    await new RejectSuggestionUseCase(suggestions, log, notifier, clock).execute({
      ...reviewer,
      suggestionId: id,
      reason: ' Es el título original ',
    });

    assert.equal(catalog.books.get('dune')?.title, 'Dune');
    assert.deepEqual(suggestions.stored[0]?.resolution?.reason, 'Es el título original');
    assert.deepEqual(log.entries[0]?.detail, 'ana: Es el título original');
    assert.deepEqual(notifier.notices.at(-1), 'suggestion rejected>ana');
  });

  it('shows the reviewer what is there now, and whether it changed since', async () => {
    await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });
    const list = new ListSuggestionsQuery(suggestions, catalog);

    const fresh = (await list.execute({})).items[0];
    assert.deepEqual(fresh?.book, {
      current: { title: 'Dune', authors: ['Someone'] },
      proposed: { title: 'Duna' },
    });
    assert.equal(fresh?.isStale, false);

    await catalog.correctBook('dune', { title: 'Dune (Herbert)', authors: ['Someone'] });
    assert.equal((await list.execute({})).items[0]?.isStale, true);
  });

  it('lets a reader see and withdraw only their own open suggestions', async () => {
    const { id } = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });
    const mine = new ListMySuggestionsQuery(suggestions);
    const withdraw = new WithdrawSuggestionUseCase(suggestions);

    assert.equal((await mine.execute({ userId: 'ana', bookId: 'dune' })).length, 1);
    assert.equal((await mine.execute({ userId: 'leo', bookId: 'dune' })).length, 0);
    await assert.rejects(withdraw.execute({ userId: 'leo', suggestionId: id }), NotFoundException);
    await withdraw.execute({ userId: 'ana', suggestionId: id });
    assert.equal((await mine.execute({ userId: 'ana', bookId: 'dune' })).length, 0);
  });

  it('forgets resolved suggestions after 90 days, never pending ones', async () => {
    const { id } = await suggest.execute({
      userId: 'ana',
      bookId: 'dune',
      book: { title: 'Duna', authors: ['Someone'] },
    });
    await new RejectSuggestionUseCase(suggestions, log, notifier, clock).execute({
      ...reviewer,
      suggestionId: id,
    });
    await suggest.execute({
      userId: 'leo',
      bookId: 'dune',
      book: { title: 'Dunas', authors: ['Someone'] },
    });
    const forget = new ForgetResolvedSuggestionsUseCase(suggestions, clock);

    assert.equal(await forget.execute(), 0);
    clock.time = new Date(clock.time.getTime() + 91 * 24 * 60 * 60 * 1000);
    assert.equal(await forget.execute(), 1);
    assert.equal(suggestions.stored.length, 1);
  });
});
