import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { BookPageState } from '../../books/book-page';
import { BookCover } from '../../books/components/book-cover';
import type { ShelfBook, ShelfEntry, ShelfList } from '../types';

export function ShelfItem({ book, list }: { book: ShelfBook; list: ShelfList }) {
  const { t } = useTranslation();
  const { title, coverUrl, entries } = book;
  const name = title ?? `ISBN ${entries[0].isbn}`;

  return (
    <li>
      <Link
        to={getPath(book)}
        state={title ? ({ edition: { title, coverUrl } } satisfies BookPageState) : undefined}
        className="-mx-3 flex gap-4 rounded-xl px-3 py-4 hover:bg-ink/5"
      >
        <BookCover url={coverUrl} title={name} className="w-14" />
        <span className="min-w-0">
          <span className="block font-semibold">{name}</span>
          {book.authors.length > 0 && (
            <span className="block text-ink/80">{book.authors.join(', ')}</span>
          )}
          {!book.bookId && (
            <span className="block text-ink/60 text-sm">{t('shelf.toComplete')}</span>
          )}
          {book.bookId &&
            entries.map(entry => (
              <span key={entry.id} className="block text-ink/60 text-sm tabular-nums">
                {describeEntry(entry) ||
                  t(book.isManual ? 'manualBook.addedByHand' : `shelf.withoutEdition.${list}`)}
              </span>
            ))}
        </span>
      </Link>
    </li>
  );
}

function getPath({ bookId, entries }: ShelfBook): string {
  const [{ isbn }] = entries;

  return bookId && (entries.length > 1 || !isbn) ? `/books/by-id/${bookId}` : `/books/${isbn}`;
}

function describeEntry({ publisher, publishedYear, isbn }: ShelfEntry): string {
  return [publisher, publishedYear, isbn].filter(Boolean).join(' · ');
}
