import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useCheck } from '../../collection/api';
import { KeptMatches } from '../../collection/components/kept-matches';
import { Icon } from '../../components/icon';
import { StatusBadge } from '../../components/status-badge';
import { useIsOnline } from '../../pwa/use-is-online';
import { useBook, useBookSearch } from '../api';
import type { BookPageState } from '../book-page';
import { getLookupProblem } from '../lookup-problem';
import type { BookMatch } from '../types';
import { BookCover } from './book-cover';
import { LookupNotice } from './lookup-notice';
import { ManualBookCard } from './manual-book-link';

export function SearchResults({ userId, text }: { userId: string; text: string }) {
  const { t, i18n } = useTranslation();
  const isOnline = useIsOnline();
  const results = useBookSearch(text, i18n.resolvedLanguage ?? 'en');

  if (results.isFetching) {
    return (
      <p role="status" className="mt-4 text-muted text-sm">
        {t('books.searching')}
      </p>
    );
  }
  if (results.isError) {
    return (
      <>
        {isOnline && (
          <div className="mt-4">
            <LookupNotice
              problem={getLookupProblem(results.error)}
              onRetry={() => results.refetch()}
            />
          </div>
        )}
        <KeptMatches userId={userId} text={text} />
      </>
    );
  }

  const matches = results.data ?? [];

  return (
    <>
      <p role="status" className="mt-4 mb-1 text-muted text-[13px]">
        {matches.length > 0
          ? t('books.results', { count: matches.length, text })
          : t('books.noResults', { text })}
      </p>
      <ul>
        {matches.map(match => (
          <SearchResult key={getPath(match)} userId={userId} match={match} />
        ))}
      </ul>
      <div className="mt-4">
        <ManualBookCard title={text} />
      </div>
    </>
  );
}

function getPath({ book, isbn }: BookMatch): string {
  if (book.source) {
    return `/books/${book.source.provider}/${book.source.bookId}`;
  }

  return isbn ? `/books/${isbn}` : `/books/by-id/${book.id}`;
}

function SearchResult({ userId, match }: { userId: string; match: BookMatch }) {
  const { t } = useTranslation();
  const { book, edition } = match;
  const opened = useBook(book.source ?? { id: book.id ?? '' }, false);
  const bookId = book.id ?? opened.data?.id;
  const details = [
    book.authors.join(', '),
    edition.publisher,
    edition.publishedYear,
    !book.source && t('manualBook.addedByHand'),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <li className="border-line border-t">
      <Link
        to={getPath(match)}
        state={{ edition } satisfies BookPageState}
        className="-mx-2 flex items-center gap-3.5 rounded-xl px-2 py-3 hover:bg-ink/5"
      >
        <BookCover url={edition.coverUrl} title={edition.title} isSmall className="w-[52px]" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-display font-semibold text-[17px] leading-tight">
            {edition.title}
          </span>
          {details && <span className="text-muted text-[13px]">{details}</span>}
          {bookId && <MatchStatus userId={userId} bookId={bookId} isbn={match.isbn} />}
        </span>
        <Icon name="chevron" className="size-[18px] text-muted" />
      </Link>
    </li>
  );
}

function MatchStatus({ userId, bookId, isbn }: { userId: string; bookId: string; isbn?: string }) {
  const { t } = useTranslation();
  const check = useCheck(userId, { bookId, isbn });

  if (!check.data) {
    return null;
  }
  if (isbn && check.data.ownership === 'another-edition') {
    return (
      <StatusBadge tone="other" icon="swap" isSmall>
        {t('status.otherEdition')}
      </StatusBadge>
    );
  }
  if (check.data.ownership !== 'not-owned') {
    return (
      <StatusBadge tone="owned" icon="check" isSmall>
        {t('status.owned')}
      </StatusBadge>
    );
  }

  return check.data.isWanted || (!isbn && check.data.wantedBooks.length > 0) ? (
    <StatusBadge tone="wanted" icon="heart" isSmall>
      {t('status.wanted')}
    </StatusBadge>
  ) : null;
}
