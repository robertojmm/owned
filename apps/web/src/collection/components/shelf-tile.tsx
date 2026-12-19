import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { BookPageState } from '../../books/book-page';
import { BookCover } from '../../books/components/book-cover';
import { Icon } from '../../components/icon';
import { ReadingMark } from '../../reading/components/reading-mark';
import type { BookReadings } from '../../reading/types';
import { shelfPath } from '../shelf-path';
import type { ShelfBook } from '../types';

export function ShelfTile({ book, readings }: { book: ShelfBook; readings?: BookReadings }) {
  const { t } = useTranslation();
  const { title, coverUrl, entries, authors } = book;

  if (!title) {
    return (
      <li>
        <Link to={shelfPath(book)} className="flex flex-col gap-2">
          <span className="flex aspect-2/3 items-center justify-center rounded-[8px] border border-line border-dashed text-other">
            <Icon name="clock" className="size-[26px]" />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="font-semibold text-xs tabular-nums">{entries[0].isbn}</span>
            <span className="text-other text-xs">{t('shelf.completingOne')}</span>
          </span>
        </Link>
      </li>
    );
  }

  return (
    <li>
      <Link
        to={shelfPath(book)}
        state={{ edition: { title, coverUrl } } satisfies BookPageState}
        className="group flex flex-col gap-2"
      >
        <BookCover
          url={coverUrl}
          title={title}
          author={authors[0]}
          className="w-full transition group-hover:-translate-y-0.5"
        />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-sm leading-tight">{title}</span>
          {authors.length > 0 && (
            <span className="truncate text-muted text-xs">{authors.join(', ')}</span>
          )}
          {readings && <ReadingMark {...readings} />}
          {entries.length > 1 && (
            <span className="text-other text-xs">
              {t('shelf.editions', { count: entries.length })}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
