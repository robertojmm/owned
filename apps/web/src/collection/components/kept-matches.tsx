import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import type { BookPageState } from '../../books/book-page';
import { BookCover } from '../../books/components/book-cover';
import { Icon } from '../../components/icon';
import { StatusBadge } from '../../components/status-badge';
import { useKeptShelves } from '../api';
import { arrangeShelf } from '../arrange-shelf';
import { shelfPath } from '../shelf-path';
import type { ShelfBook } from '../types';

const MAX_MATCHES = 30;

export function KeptMatches({ userId, text }: { userId: string; text: string }) {
  const { t, i18n } = useTranslation();
  const shelves = useKeptShelves(userId);

  if (!shelves) {
    return null;
  }

  const arrangement = {
    filter: text,
    order: 'title',
    language: i18n.resolvedLanguage ?? 'en',
  } as const;
  const matches = [
    ...arrangeShelf(shelves.owned, arrangement).map(book => ({ book, isOwned: true })),
    ...arrangeShelf(shelves.wanted, arrangement).map(book => ({ book, isOwned: false })),
  ];

  return (
    <section className="mt-5">
      <h2 className="font-display font-medium text-xl">{t('pwa.amongYours')}</h2>
      <p role="status" className="mt-1 mb-2 text-[13px] text-muted">
        {matches.length > 0
          ? t('books.results', { count: matches.length, text })
          : t('pwa.noneAmongYours', { text })}
      </p>
      <ul>
        {matches.slice(0, MAX_MATCHES).map(({ book, isOwned }) => (
          <KeptMatch key={book.entries[0].id} book={book} isOwned={isOwned} />
        ))}
      </ul>
    </section>
  );
}

function KeptMatch({ book, isOwned }: { book: ShelfBook; isOwned: boolean }) {
  const { t } = useTranslation();
  const title = book.title ?? `ISBN ${book.entries[0].isbn}`;

  return (
    <li className="border-line border-t">
      <Link
        to={shelfPath(book)}
        state={{ edition: { title, coverUrl: book.coverUrl } } satisfies BookPageState}
        className="-mx-2 flex items-center gap-3.5 rounded-xl px-2 py-3 hover:bg-ink/5"
      >
        <BookCover url={book.coverUrl} title={title} isSmall className="w-[52px]" />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-display font-semibold text-[17px] leading-tight">{title}</span>
          <span className="text-[13px] text-muted">{book.authors.join(', ')}</span>
          <StatusBadge
            tone={isOwned ? 'owned' : 'wanted'}
            icon={isOwned ? 'check' : 'heart'}
            isSmall
          >
            {t(isOwned ? 'status.owned' : 'status.wanted')}
          </StatusBadge>
        </span>
        <Icon name="chevron" className="size-[18px] text-muted" />
      </Link>
    </li>
  );
}
