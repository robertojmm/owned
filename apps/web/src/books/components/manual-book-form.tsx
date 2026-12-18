import { type FormEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ApiError } from '../../api/client';
import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import { IsbnScanner } from '../../scanner/components/isbn-scanner';
import { type ManualBookError, type ManualBookField, parseManualBook } from '../parse-manual-book';
import { parseIsbn } from '../parse-search';
import type { NewBook } from '../types';
import { AuthorsField } from './authors-field';
import { BookCover } from './book-cover';

interface ManualBookFormProps {
  heading: string;
  subtitle?: string;
  initial: Partial<Record<ManualBookField, string>>;
  error: Error | null;
  onSubmit: (book: NewBook, button: string | undefined) => void;
  children: ReactNode;
  after?: ReactNode;
}

export function ManualBookForm({
  heading,
  subtitle,
  initial,
  error,
  onSubmit,
  children,
  after,
}: ManualBookFormProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(initial.title ?? '');
  const [authors, setAuthors] = useState(splitAuthors(initial.authors));
  const [isbn, setIsbn] = useState(initial.isbn ?? '');
  const [problem, setProblem] = useState<ManualBookError | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const hasIsbn = Boolean(isbn.trim());

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const { submitter } = event.nativeEvent as SubmitEvent;
    const fields = new FormData(event.currentTarget);
    const parsed = parseManualBook(field => String(fields.get(field) ?? ''));

    if ('error' in parsed) {
      setProblem(parsed.error);
      return;
    }

    setProblem(null);
    onSubmit(parsed.book, submitter instanceof HTMLButtonElement ? submitter.value : undefined);
  };

  return (
    <form onSubmit={submit} onChange={() => setProblem(null)} noValidate className="flex flex-col">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display font-semibold text-[30px] leading-tight lg:text-[36px]">
            {heading}
          </h1>
          {subtitle && <p className="text-[15px] text-muted leading-snug">{subtitle}</p>}
        </div>
        <BookCover
          title={title.trim() || t('manualBook.bookTitle')}
          author={authors[0]}
          className="w-[76px] shrink-0"
        />
      </div>

      <div className="mt-6 flex flex-col gap-[18px]">
        <TextField
          label={t('manualBook.bookTitle')}
          name="title"
          value={title}
          onChange={event => setTitle(event.target.value)}
          maxLength={300}
          autoComplete="off"
        />
        <AuthorsField initial={authors} onChange={setAuthors} />
        <TextField
          label="ISBN"
          hint={t('manualBook.isbnHint')}
          placeholder={t('manualBook.optional')}
          name="isbn"
          value={isbn}
          inputMode="numeric"
          onChange={event => setIsbn(event.target.value)}
          maxLength={30}
          autoComplete="off"
          required={false}
          trailing={
            <button
              type="button"
              aria-label={t('manualBook.scanIsbn')}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full text-accent hover:bg-ink/5"
              onClick={() => setIsScanning(true)}
            >
              <Icon name="camera" />
            </button>
          }
        />
        {isScanning && (
          <IsbnScanner
            onIsbn={scanned => {
              setIsbn(scanned);
              setProblem(null);
              setIsScanning(false);
            }}
            onClose={() => setIsScanning(false)}
          />
        )}
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label={t('manualBook.publisher')}
            placeholder={t('manualBook.optional')}
            name="publisher"
            defaultValue={initial.publisher}
            maxLength={200}
            autoComplete="off"
            required={false}
            disabled={!hasIsbn}
          />
          <TextField
            label={t('manualBook.year')}
            placeholder={t('manualBook.optional')}
            name="publishedYear"
            defaultValue={initial.publishedYear}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            required={false}
            disabled={!hasIsbn}
          />
        </div>
        {!hasIsbn && (
          <p className="-mt-2.5 text-muted text-xs">{t('manualBook.editionNeedsIsbn')}</p>
        )}

        {problem && (
          <p role="alert" className="text-accent text-sm">
            {t(`manualBook.errors.${problem}`)}
          </p>
        )}
        {error && !problem && <SaveError error={error} isbn={parseIsbn(isbn)} />}
        {after}
      </div>

      <div className="h-28 lg:hidden" />
      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2.5 border-line border-t bg-surface-deep/95 px-5 pt-3.5 pb-[max(env(safe-area-inset-bottom),20px)] backdrop-blur lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0">
        {children}
      </div>
    </form>
  );
}

function splitAuthors(text: string | undefined): string[] {
  return (text ?? '')
    .split(',')
    .map(author => author.trim())
    .filter(Boolean);
}

function SaveError({ error, isbn }: { error: Error; isbn: string | undefined }) {
  const { t } = useTranslation();
  const isKnown = error instanceof ApiError && error.status === 409;

  return (
    <p role="alert" className="text-accent text-sm">
      {t(isKnown ? 'manualBook.errors.alreadyKnown' : 'manualBook.errors.unexpected')}{' '}
      {isKnown && (
        <Link to={`/books/${isbn}`} className="underline underline-offset-4">
          {t('manualBook.seeBook')}
        </Link>
      )}
    </p>
  );
}
