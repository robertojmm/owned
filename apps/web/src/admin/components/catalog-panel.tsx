import { useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/icon';
import { Segmented } from '../../components/segmented';
import { TextField } from '../../components/text-field';
import { type CatalogBook, type CoverFilter, useCatalog } from '../api';
import { BADGE, CARD } from './admin-styles';
import { CatalogBookDetailPanel } from './catalog-book-detail';
import { Pager } from './pager';

export function CatalogPanel() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [cover, setCover] = useState<CoverFilter | 'all'>('all');
  const [openBookId, setOpenBookId] = useState<string>();
  const deferredSearch = useDeferredValue(search.trim());
  const catalog = useCatalog(deferredSearch, page, cover === 'all' ? undefined : cover);

  if (openBookId) {
    return <CatalogBookDetailPanel bookId={openBookId} onClose={() => setOpenBookId(undefined)} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('admin.catalog.search')}
        type="search"
        name="catalog-search"
        value={search}
        required={false}
        autoComplete="off"
        placeholder={t('admin.catalog.searchPlaceholder')}
        onChange={event => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      <div className="overflow-x-auto">
        <Segmented<CoverFilter | 'all'>
          label={t('admin.catalog.coverFilter')}
          isCompact
          options={(['all', 'missing', 'borrowed', 'chosen'] as const).map(value => ({
            value,
            label: t(`admin.catalog.coverFilters.${value}`),
          }))}
          value={cover}
          onChange={value => {
            setCover(value);
            setPage(1);
          }}
        />
      </div>
      {catalog.isError && <p className="text-muted">{t('admin.loadFailed')}</p>}
      {catalog.data && (
        <>
          <p className="text-muted text-sm">
            {t('admin.catalog.count', { count: catalog.data.total })}
          </p>
          <ul className="flex flex-col gap-3">
            {catalog.data.items.map(book => (
              <li key={book.bookId}>
                <CatalogRow book={book} onOpen={() => setOpenBookId(book.bookId)} />
              </li>
            ))}
          </ul>
          <Pager {...catalog.data} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export function CatalogRow({
  book,
  onOpen,
  action,
}: {
  book: CatalogBook;
  onOpen: () => void;
  action?: string;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className={`${CARD} w-full cursor-pointer text-left hover:bg-raised`}
      onClick={onOpen}
    >
      <span className="flex items-start gap-3">
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-semibold text-[16px]">{book.title}</span>
          <span className="text-muted text-sm">{book.authors.join(', ')}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className={`${BADGE} border-line text-muted`}>
              {t(book.isFromOpenLibrary ? 'admin.catalog.openLibrary' : 'admin.catalog.byHand')}
            </span>
            <BookFigures book={book} />
          </span>
        </span>
        {action ? (
          <span className="shrink-0 font-semibold text-accent text-sm">{action}</span>
        ) : (
          <Icon name="chevron" className="size-[18px] shrink-0 text-muted" />
        )}
      </span>
    </button>
  );
}

export function BookFigures({ book }: { book: CatalogBook }) {
  const { t } = useTranslation();

  return (
    <span>
      {[
        t('admin.catalog.editions', { count: book.editionCount }),
        t('admin.catalog.owners', { count: book.ownerCount }),
        t('admin.catalog.wishers', { count: book.wisherCount }),
        t('admin.catalog.readers', { count: book.readerCount }),
      ].join(' · ')}
    </span>
  );
}
