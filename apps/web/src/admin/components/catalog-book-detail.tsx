import { type FormEvent, useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AuthorsField } from '../../books/components/authors-field';
import { BookCover } from '../../books/components/book-cover';
import { nameLanguage } from '../../books/components/edition-information';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import {
  adminProblemOf,
  type CatalogBook,
  type CatalogBookDetail,
  type CatalogEdition,
  useCatalog,
  useCatalogBook,
  useCorrectBook,
  useCorrectEdition,
  useMergeBooks,
  useRefreshBook,
} from '../api';
import { ALERT, BADGE, CARD, DANGER_BUTTON, SECTION_TITLE } from './admin-styles';
import { BookFigures, CatalogRow } from './catalog-panel';
import { CoverPicker } from './cover-picker';

interface DetailProps {
  bookId: string;
  onClose: () => void;
}

export function CatalogBookDetailPanel({ bookId, onClose }: DetailProps) {
  const { t } = useTranslation();
  const book = useCatalogBook(bookId);

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className="inline-flex cursor-pointer items-center gap-1 self-start text-muted text-sm hover:text-ink"
        onClick={onClose}
      >
        <Icon name="back" className="size-[18px]" />
        {t('admin.catalog.back')}
      </button>
      {book.isError && <p className="text-muted">{t('admin.catalog.gone')}</p>}
      {book.data && <Detail book={book.data} />}
    </div>
  );
}

function Detail({ book }: { book: CatalogBookDetail }) {
  const { t } = useTranslation();

  return (
    <>
      <section className={CARD}>
        <div className="flex flex-col gap-1">
          <h2 className="font-display font-semibold text-[24px] leading-tight">{book.title}</h2>
          <span className="text-muted">{book.authors.join(', ')}</span>
          <span className="flex flex-wrap items-center gap-1.5 text-[13px]">
            <span className={`${BADGE} border-line text-muted`}>
              {t(book.isFromOpenLibrary ? 'admin.catalog.openLibrary' : 'admin.catalog.byHand')}
            </span>
            <BookFigures book={book} />
          </span>
        </div>
        <BookCorrectionForm key={`${book.title}|${book.authors.join('|')}`} book={book} />
      </section>

      <section className={CARD}>
        <h2 className={SECTION_TITLE}>{t('admin.catalog.editionsTitle')}</h2>
        <ul className="flex flex-col divide-y divide-line">
          {book.editions.map(edition => (
            <EditionRow key={edition.isbn} edition={edition} author={book.authors[0]} />
          ))}
        </ul>
      </section>

      {book.isFromOpenLibrary && <RefreshSection bookId={book.bookId} />}

      <MergeSection book={book} />
    </>
  );
}

function RefreshSection({ bookId }: { bookId: string }) {
  const { t, i18n } = useTranslation();
  const refresh = useRefreshBook(bookId);
  const displayLanguage = i18n.resolvedLanguage ?? i18n.language;
  const together = (items: string[]) =>
    new Intl.ListFormat(displayLanguage, { type: 'conjunction' }).format(items);
  const sources = [...new Set(refresh.data?.descriptions.map(({ source }) => source))];
  const synopses = sources.map(source => {
    const languages = (refresh.data?.descriptions ?? [])
      .filter(description => description.source === source)
      .map(({ language }) =>
        language ? nameLanguage(language, displayLanguage) : t('admin.catalog.unknownLanguage'),
      );

    return `${t(`admin.catalog.sourceNames.${source}`)} (${together(languages)})`;
  });

  return (
    <section className={CARD}>
      <h2 className={SECTION_TITLE}>{t('admin.catalog.refreshTitle')}</h2>
      <p className="text-muted text-sm leading-relaxed">{t('admin.catalog.refreshWhat')}</p>
      <button
        type="button"
        className={`self-start ${SMALL_OTHER_BUTTON}`}
        disabled={refresh.isPending}
        onClick={() => refresh.mutate()}
      >
        <Icon name="refresh" className="size-[18px]" />
        {t(refresh.isPending ? 'admin.catalog.refreshing' : 'admin.catalog.refresh')}
      </button>
      {refresh.data && (
        <p role="status" className="text-sm leading-relaxed">
          <span className="font-semibold text-owned">{t('admin.catalog.refreshed')}</span>{' '}
          {synopses.length > 0
            ? t('admin.catalog.refreshedSynopses', { list: together(synopses) })
            : t('admin.catalog.refreshedNone')}{' '}
          {refresh.data.editionCount > 0 &&
            t('admin.catalog.refreshedEditions', { count: refresh.data.editionCount })}
        </p>
      )}
      {refresh.isError && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(refresh.error)}`)}
        </p>
      )}
    </section>
  );
}

function BookCorrectionForm({ book }: { book: CatalogBookDetail }) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(book.title);
  const [authors, setAuthors] = useState(book.authors);
  const correct = useCorrectBook(book.bookId);
  const isChanged = title.trim() !== book.title || authors.join('|') !== book.authors.join('|');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    correct.mutate({ title, authors });
  };

  return (
    <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={submit}>
      <h3 className="font-semibold text-sm">{t('admin.catalog.correctBook')}</h3>
      <TextField
        label={t('admin.catalog.title')}
        name="title"
        value={title}
        maxLength={300}
        onChange={event => setTitle(event.target.value)}
      />
      <AuthorsField initial={book.authors} onChange={setAuthors} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          className={SMALL_MAIN_BUTTON}
          disabled={!isChanged || correct.isPending || !title.trim() || authors.length === 0}
        >
          {t('admin.catalog.save')}
        </button>
        {correct.isSuccess && !isChanged && (
          <span role="status" className="text-owned text-sm">
            {t('admin.catalog.saved')}
          </span>
        )}
      </div>
      {correct.isError && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(correct.error)}`)}
        </p>
      )}
    </form>
  );
}

function EditionRow({ edition, author }: { edition: CatalogEdition; author?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<'correction' | 'cover'>();
  const coverState = edition.isCoverChosen
    ? 'chosen'
    : edition.isCoverBorrowed
      ? 'borrowed'
      : edition.coverUrl
        ? undefined
        : 'missing';

  return (
    <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <BookCover
          url={edition.coverUrl}
          title={edition.title}
          author={author}
          isSmall
          className="w-11"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-semibold text-sm">
            {[edition.title, edition.subtitle].filter(Boolean).join(': ')}
          </span>
          <span className="text-[13px] text-muted">
            {[
              `ISBN ${edition.isbn}`,
              edition.publisher,
              edition.publishedYear,
              edition.language?.toUpperCase(),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
          <span className="text-[13px]">
            {t('admin.catalog.owners', { count: edition.ownerCount })}
          </span>
          {coverState && (
            <span className={`${BADGE} mt-1 self-start border-line text-muted`}>
              {t(`admin.catalog.coverStates.${coverState}`)}
            </span>
          )}
        </div>
        {!open && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className={`${SMALL_OTHER_BUTTON} h-9 px-4`}
              onClick={() => setOpen('cover')}
            >
              {t('admin.catalog.cover')}
            </button>
            <button
              type="button"
              className={`${SMALL_OTHER_BUTTON} h-9 px-4`}
              onClick={() => setOpen('correction')}
            >
              {t('admin.catalog.correct')}
            </button>
          </div>
        )}
      </div>
      {open === 'correction' && <EditionForm edition={edition} onDone={() => setOpen(undefined)} />}
      {open === 'cover' && (
        <CoverPicker edition={edition} author={author} onDone={() => setOpen(undefined)} />
      )}
    </li>
  );
}

function EditionForm({ edition, onDone }: { edition: CatalogEdition; onDone: () => void }) {
  const { t } = useTranslation();
  const correct = useCorrectEdition(edition.isbn);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? '').trim() || undefined;
    const year = text('publishedYear');

    correct.mutate(
      {
        title: text('title') ?? '',
        subtitle: text('subtitle'),
        publisher: text('publisher'),
        publishedYear: year ? Number(year) : undefined,
        language: text('language')?.toLowerCase(),
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form className="flex flex-col gap-3 rounded-[14px] bg-raised p-3.5" onSubmit={submit}>
      <TextField
        label={t('admin.catalog.title')}
        name="title"
        defaultValue={edition.title}
        maxLength={300}
      />
      <TextField
        label={t('admin.catalog.subtitle')}
        name="subtitle"
        defaultValue={edition.subtitle}
        maxLength={300}
        required={false}
      />
      <TextField
        label={t('admin.catalog.publisher')}
        name="publisher"
        defaultValue={edition.publisher}
        maxLength={200}
        required={false}
      />
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label={t('admin.catalog.year')}
          name="publishedYear"
          type="number"
          inputMode="numeric"
          min={1000}
          max={2100}
          defaultValue={edition.publishedYear}
          required={false}
        />
        <TextField
          label={t('admin.catalog.language')}
          name="language"
          defaultValue={edition.language}
          pattern="[A-Za-z]{2,3}"
          maxLength={3}
          placeholder="es"
          required={false}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={SMALL_MAIN_BUTTON} disabled={correct.isPending}>
          {t('admin.catalog.save')}
        </button>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={onDone}>
          {t('admin.cancel')}
        </button>
      </div>
      {correct.isError && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(correct.error)}`)}
        </p>
      )}
    </form>
  );
}

function MergeSection({ book }: { book: CatalogBookDetail }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<CatalogBook>();
  const [typed, setTyped] = useState('');
  const deferredSearch = useDeferredValue(search.trim());
  const candidates = useCatalog(deferredSearch || book.title.toLowerCase(), 1);
  const merge = useMergeBooks(book.bookId);
  const word = t('admin.catalog.mergeWord');
  const others = candidates.data?.items.filter(({ bookId }) => bookId !== book.bookId) ?? [];

  if (merge.isSuccess) {
    return (
      <section className={CARD}>
        <h2 className={SECTION_TITLE}>{t('admin.catalog.mergeTitle')}</h2>
        <p role="status" className="text-owned text-sm">
          {t('admin.catalog.merged', {
            editions: t('admin.catalog.editions', { count: merge.data.editionCount }),
            readers: t('admin.catalog.affected', { count: merge.data.readerCount }),
          })}
        </p>
        <button
          type="button"
          className={`self-start ${SMALL_OTHER_BUTTON}`}
          onClick={() => {
            merge.reset();
            setChosen(undefined);
            setTyped('');
          }}
        >
          {t('admin.catalog.mergeAnother')}
        </button>
      </section>
    );
  }

  return (
    <section className={`${CARD} border-wanted/30`}>
      <h2 className={SECTION_TITLE}>{t('admin.catalog.mergeTitle')}</h2>
      <p className="text-muted text-sm leading-relaxed">
        {t('admin.catalog.mergeWhat', { title: book.title })}
      </p>
      {!chosen ? (
        <>
          <TextField
            label={t('admin.catalog.mergeSearch')}
            type="search"
            name="merge-search"
            value={search}
            required={false}
            autoComplete="off"
            placeholder={book.title}
            onChange={event => setSearch(event.target.value)}
          />
          {others.length === 0 ? (
            <p className="text-muted text-sm">{t('admin.catalog.noCandidates')}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {others.map(other => (
                <li key={other.bookId}>
                  <CatalogRow
                    book={other}
                    action={t('admin.catalog.choose')}
                    onOpen={() => setChosen(other)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={event => {
            event.preventDefault();
            merge.mutate(chosen.bookId);
          }}
        >
          <div className={ALERT}>
            <p className="font-semibold">
              {t('admin.catalog.mergePreview', { gone: chosen.title, kept: book.title })}
            </p>
            <p className="mt-1">
              <BookFigures book={chosen} />
            </p>
            <p className="mt-1">{t('admin.catalog.mergeRules')}</p>
          </div>
          <TextField
            label={t('admin.catalog.typeWord', { word })}
            name="confirmation"
            value={typed}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={event => setTyped(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={DANGER_BUTTON}
              disabled={typed.trim().toLowerCase() !== word || merge.isPending}
            >
              {t('admin.catalog.mergeConfirm')}
            </button>
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              onClick={() => {
                setChosen(undefined);
                setTyped('');
                merge.reset();
              }}
            >
              {t('admin.cancel')}
            </button>
          </div>
          {merge.isError && (
            <p role="alert" className={ALERT}>
              {t(`admin.problems.${adminProblemOf(merge.error)}`)}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
