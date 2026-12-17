import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { Notice } from '../../components/notice';
import { useShelf } from '../api';
import { arrangeShelf, SHELF_ORDERS, toShelfOrder } from '../arrange-shelf';
import type { ShelfList } from '../types';
import { ShelfItem } from './shelf-item';

const PAGE_SIZE = 50;
const FIELD =
  'rounded-full border border-ink/25 bg-surface-deep/70 px-5 py-2.5 text-ink outline-accent placeholder:text-ink/50 focus:border-accent focus:outline-2';

export function Shelf({ userId, list }: { userId: string; list: ShelfList }) {
  const { t, i18n } = useTranslation();
  const shelf = useShelf(userId, list);
  const [searchParams, setSearchParams] = useSearchParams();
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  const filter = searchParams.get('q') ?? '';
  const order = toShelfOrder(searchParams.get('order'));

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

  if (!shelf.data) {
    return shelf.isError && !shelf.isFetching ? (
      <Notice
        title={t('shelf.failed')}
        hint={t('books.problems.unexpected.hint')}
        onRetry={() => shelf.refetch()}
      />
    ) : (
      <p role="status" className="text-ink/75">
        {t('shelf.loading')}
      </p>
    );
  }
  if (shelf.data.length === 0) {
    return <p role="status">{t(`shelf.empty.${list}`)}</p>;
  }

  const books = arrangeShelf(shelf.data, {
    filter,
    order,
    language: i18n.resolvedLanguage ?? 'en',
  });

  return (
    <>
      <search className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label={t('shelf.filter')}
          placeholder={t('shelf.filter')}
          autoComplete="off"
          value={filter}
          onChange={event => change('q', event.target.value)}
          className={`min-w-0 flex-1 basis-56 ${FIELD}`}
        />
        <select
          aria-label={t('shelf.order')}
          value={order}
          onChange={event => change('order', event.target.value)}
          className={`cursor-pointer ${FIELD}`}
        >
          {SHELF_ORDERS.map(value => (
            <option key={value} value={value} className="bg-surface text-ink">
              {t(`shelf.orders.${value}`)}
            </option>
          ))}
        </select>
      </search>
      <p role="status" className="mt-4 text-ink/60 text-sm">
        {filter.trim()
          ? t('shelf.matches', { count: books.length, total: shelf.data.length })
          : t('shelf.count', { count: books.length })}
      </p>
      <ul className="mt-2 divide-y divide-ink/10">
        {books.slice(0, shownCount).map(book => (
          <ShelfItem key={book.bookId ?? book.entries[0].id} book={book} list={list} />
        ))}
      </ul>
      {books.length > shownCount && (
        <button
          type="button"
          className="mt-6 cursor-pointer rounded-full border border-ink/40 px-5 py-2.5 font-semibold hover:bg-ink/10"
          onClick={() => setShownCount(shownCount + PAGE_SIZE)}
        >
          {t('shelf.showMore')}
        </button>
      )}
    </>
  );
}
