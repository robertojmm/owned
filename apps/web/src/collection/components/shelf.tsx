import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { isDemo, useSession } from '../../auth/auth-client';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { Notice } from '../../components/notice';
import { useReadings } from '../../reading/api';
import { ShareWishList } from '../../sharing/components/share-wish-list';
import { useShelf } from '../api';
import { arrangeShelf, SHELF_ORDERS, toShelfOrder } from '../arrange-shelf';
import type { ShelfFilter } from '../shelf-filter';
import {
  FORMAT_FILTERS,
  filterShelf,
  hasEbooks,
  isReadingFilter,
  SHELF_FILTERS,
  toShelfFilter,
} from '../shelf-filter';
import type { ShelfBook, ShelfList } from '../types';
import { ShelfTile } from './shelf-tile';
import { WishRow } from './wish-row';

const PAGE_SIZE = 60;

export function Shelf({ userId, list }: { userId: string; list: ShelfList }) {
  const { t, i18n } = useTranslation();
  const shelf = useShelf(userId, list);
  const session = useSession();
  const owned = useShelf(userId, 'owned', list === 'wanted');
  const { data: readings } = useReadings(userId, list === 'owned');
  const readingsByBook = useMemo(
    () => new Map(readings?.map(book => [book.bookId, book])),
    [readings],
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  const text = searchParams.get('q') ?? '';
  const order = toShelfOrder(searchParams.get('order'));
  const isMixed = hasEbooks(shelf.data ?? []);
  const filters = SHELF_FILTERS.filter(
    value =>
      (readings || !isReadingFilter(value)) &&
      (isMixed || !FORMAT_FILTERS.some(format => format === value)),
  );
  const asked = list === 'owned' ? toShelfFilter(searchParams.get('show')) : 'all';
  const filter = filters.includes(asked) ? asked : 'all';
  const total = shelf.data?.length ?? 0;
  const completing = shelf.data?.filter(book => !book.bookId).length ?? 0;

  const change = (name: string, value: string) => {
    setShownCount(PAGE_SIZE);
    setSearchParams(
      params => {
        if (value) {
          params.set(name, value);
        } else {
          params.delete(name);
        }

        return params;
      },
      { replace: true },
    );
  };

  const books = arrangeShelf(filterShelf(shelf.data ?? [], filter, readingsByBook), {
    filter: text,
    order,
    language: i18n.resolvedLanguage ?? 'en',
  });
  const ownedBookIds = new Set(owned.data?.map(({ bookId }) => bookId).filter(Boolean));

  return (
    <div className="flex flex-col gap-4">
      <title>{`${t(`shelf.${list}`)} · Owned?`}</title>
      <header className="flex items-start justify-between gap-4 lg:items-end">
        <div className="flex flex-col gap-1">
          <h1 className="font-display font-semibold text-[34px] leading-[1.05] lg:text-[40px]">
            {t(`shelf.${list}`)}
          </h1>
          {shelf.data && (
            <p role="status" className="text-[15px] text-muted">
              {text.trim() || filter !== 'all'
                ? t('shelf.matches', { count: books.length, total })
                : list === 'owned'
                  ? [
                      t('shelf.count', { count: total }),
                      completing > 0 && t('shelf.completing', { count: completing }),
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : t('shelf.wantedCount', { count: total })}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <label className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[14px] border border-line hover:bg-ink/5">
            <Icon name="sort" />
            <select
              aria-label={t('shelf.order')}
              value={order}
              onChange={event => change('order', event.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              {SHELF_ORDERS.map(value => (
                <option key={value} value={value} className="bg-surface text-ink">
                  {t(`shelf.orders.${value}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {list === 'wanted' && shelf.data && !isDemo(session.data?.user) && (
        <ShareWishList userId={userId} hasWishes={total > 0} />
      )}

      {!shelf.data &&
        (shelf.isError && !shelf.isFetching ? (
          <Notice
            title={t('shelf.failed')}
            hint={t('books.problems.unexpected.hint')}
            onRetry={() => shelf.refetch()}
          />
        ) : (
          <p role="status" className="text-muted">
            {t('shelf.loading')}
          </p>
        ))}

      {shelf.data?.length === 0 && <p role="status">{t(`shelf.empty.${list}`)}</p>}

      {total > 0 && (
        <>
          <search className="flex h-[50px] items-center gap-2.5 rounded-[14px] border border-line bg-surface px-4 focus-within:border-accent">
            <Icon name="search" className="size-[18px] text-muted" />
            <input
              type="search"
              aria-label={t(`shelf.filter.${list}`)}
              placeholder={t(`shelf.filter.${list}`)}
              autoComplete="off"
              value={text}
              onChange={event => change('q', event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
            />
          </search>
          {list === 'owned' && (
            <Chips
              filters={filters}
              filter={filter}
              className="-mx-5 flex px-5 lg:mx-0 lg:px-0"
              onChange={value => change('show', value)}
            />
          )}
          {list === 'owned' ? (
            <ul className="grid grid-cols-3 gap-x-5 gap-y-[18px] sm:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:gap-x-8 lg:gap-y-6">
              {books.slice(0, shownCount).map(book => (
                <ShelfTile
                  key={keyOf(book)}
                  book={book}
                  readings={book.bookId ? readingsByBook.get(book.bookId) : undefined}
                />
              ))}
            </ul>
          ) : (
            <ul>
              {books.slice(0, shownCount).map(book => (
                <WishRow
                  key={keyOf(book)}
                  userId={userId}
                  book={book}
                  hasOtherEdition={Boolean(book.bookId && ownedBookIds.has(book.bookId))}
                />
              ))}
            </ul>
          )}
          {books.length > shownCount && (
            <button
              type="button"
              className={`self-start ${SMALL_OTHER_BUTTON}`}
              onClick={() => setShownCount(shownCount + PAGE_SIZE)}
            >
              {t('shelf.showMore')}
            </button>
          )}
        </>
      )}
    </div>
  );
}

function keyOf(book: ShelfBook): string {
  return book.bookId ?? book.entries[0].id;
}

interface ChipsProps {
  filters: readonly ShelfFilter[];
  filter: ShelfFilter;
  className: string;
  onChange: (value: string) => void;
}

function Chips({ filters, filter, className, onChange }: ChipsProps) {
  const { t } = useTranslation();

  return (
    <div className={`gap-2 overflow-x-auto [scrollbar-width:none] ${className}`}>
      {filters.map(value => (
        <button
          key={value}
          type="button"
          aria-pressed={value === filter}
          className={`h-9 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-sm ${
            value === filter
              ? 'bg-ink font-semibold text-surface-deep'
              : 'border border-line font-medium text-ink hover:bg-ink/5'
          }`}
          onClick={() => onChange(value === 'all' ? '' : value)}
        >
          {t(`shelf.filters.${value}`)}
        </button>
      ))}
    </div>
  );
}
