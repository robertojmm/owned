import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { BookPageState } from '../../books/book-page';
import { BookCover } from '../../books/components/book-cover';
import { Icon } from '../../components/icon';
import { ReadingMark } from '../../reading/components/reading-mark';
import type { BookReadings } from '../../reading/types';
import { formatsOf } from '../shelf-filter';
import { shelfPath } from '../shelf-path';
import type { ShelfBook } from '../types';

export function ShelfTile({ book, readings }: { book: ShelfBook; readings?: BookReadings }) {
  const { t } = useTranslation();
  const { title, coverUrl, entries, authors } = book;
  const formats = formatsOf(book);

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
        <span className="relative transition group-hover:-translate-y-0.5">
          <BookCover url={coverUrl} title={title} author={authors[0]} className="w-full" />
          {formats.includes('ebook') && (
            <span className="absolute top-1.5 right-1.5 flex h-[22px] items-center gap-1 rounded-full bg-[rgba(12,14,20,0.82)] px-[7px] font-bold text-[10px] text-ebook">
              <Icon name="ebook" className="size-[11px]" strokeWidth={2.6} />
              {t(formats.length > 1 ? 'shelf.bothBadge' : 'shelf.ebookBadge')}
            </span>
          )}
        </span>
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
