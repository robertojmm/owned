import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useBookSearch } from '../api';
import type { BookPageState } from '../book-page';
import { getLookupProblem } from '../lookup-problem';
import type { BookMatch } from '../types';
import { BookCover } from './book-cover';
import { LookupNotice } from './lookup-notice';

export function SearchResults({ text }: { text: string }) {
  const { t, i18n } = useTranslation();
  const results = useBookSearch(text, i18n.resolvedLanguage ?? 'en');

  if (results.isFetching) {
    return (
      <p role="status" className="text-ink/75">
        {t('books.searching')}
      </p>
    );
  }
  if (results.isError) {
    return (
      <LookupNotice problem={getLookupProblem(results.error)} onRetry={() => results.refetch()} />
    );
  }
  if (!results.data?.length) {
    return <p role="status">{t('books.noResults', { text })}</p>;
  }

  return (
    <ul className="divide-y divide-ink/10">
      {results.data.map(match => (
        <SearchResult
          key={`${match.book.source.provider}:${match.book.source.bookId}`}
          match={match}
        />
      ))}
    </ul>
  );
}

function SearchResult({ match: { book, edition } }: { match: BookMatch }) {
  const { t } = useTranslation();
  const details = [edition.publisher, edition.publishedYear].filter(Boolean).join(', ');

  return (
    <li>
      <Link
        to={`/books/${book.source.provider}/${book.source.bookId}`}
        state={{ edition } satisfies BookPageState}
        className="-mx-3 flex gap-4 rounded-xl px-3 py-4 hover:bg-ink/5"
      >
        <BookCover url={edition.coverUrl} title={edition.title} className="w-14" />
        <div className="min-w-0">
          <h2 className="font-semibold">{edition.title}</h2>
          {book.authors.length > 0 && <p className="text-ink/80">{book.authors.join(', ')}</p>}
          {book.title !== edition.title && (
            <p className="text-ink/60 text-sm">{t('books.originalTitle', { title: book.title })}</p>
          )}
          {details && <p className="text-ink/60 text-sm">{details}</p>}
        </div>
      </Link>
    </li>
  );
}
