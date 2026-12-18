import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { BookPageState } from '../../books/book-page';
import { BookCover } from '../../books/components/book-cover';
import { Icon } from '../../components/icon';
import { useIsOnline } from '../../pwa/use-is-online';
import { useChangeCollection } from '../api';
import { shelfPath } from '../shelf-path';
import type { ShelfBook, ShelfEntry } from '../types';

interface WishRowProps {
  userId: string;
  book: ShelfBook;
  hasOtherEdition: boolean;
}

export function WishRow({ userId, book, hasOtherEdition }: WishRowProps) {
  const { t } = useTranslation();
  const change = useChangeCollection(userId);
  const isOnline = useIsOnline();
  const { title, coverUrl, authors, entries, bookId } = book;
  const name = title ?? `ISBN ${entries[0].isbn}`;
  const label = title ? { title, coverUrl } : undefined;

  return (
    <li className="flex items-center gap-3.5 border-line border-t py-3.5">
      <Link
        to={shelfPath(book)}
        state={title ? ({ edition: { title, coverUrl } } satisfies BookPageState) : undefined}
        className="flex min-w-0 flex-1 items-center gap-3.5"
      >
        <BookCover url={coverUrl} title={name} isSmall className="w-[52px] shrink-0" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-display font-semibold text-[18px] leading-tight">{name}</span>
          {authors.length > 0 && <span className="text-muted text-sm">{authors.join(', ')}</span>}
          {!bookId ? (
            <span className="text-other text-[13px]">{t('shelf.completingOne')}</span>
          ) : (
            entries.map(entry => (
              <span key={entry.id} className="text-[13px]">
                {describeWish(entry, t)}
              </span>
            ))
          )}
          {hasOtherEdition && (
            <span className="text-other text-[13px]">{t('shelf.otherEditionOwned')}</span>
          )}
          {change.isError && (
            <span role="alert" className="text-accent text-[13px]">
              {t('collection.changeFailed')}
            </span>
          )}
        </span>
      </Link>
      <button
        type="button"
        disabled={change.isPending || !isOnline}
        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-line px-3.5 font-semibold text-sm hover:bg-ink/5 disabled:opacity-60"
        onClick={() =>
          change.mutate({
            type: 'own',
            bookId,
            isbn: entries.find(entry => entry.isbn)?.isbn,
            label,
          })
        }
      >
        <Icon name="check" className="size-4 text-owned" strokeWidth={2.2} />
        {t('shelf.gotIt')}
      </button>
    </li>
  );
}

function describeWish(
  { isbn, publisher, publishedYear }: ShelfEntry,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (!isbn) {
    return t('shelf.anyEdition');
  }

  const edition = [publisher, publishedYear].filter(Boolean).join(', ');

  return edition ? t('shelf.onlyEdition', { edition }) : t('shelf.onlyIsbn', { isbn });
}
