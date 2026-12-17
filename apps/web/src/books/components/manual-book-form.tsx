import { type FormEvent, type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ApiError } from '../../api/client';
import { TextField } from '../../components/text-field';
import { type ManualBookError, type ManualBookField, parseManualBook } from '../parse-manual-book';
import { parseIsbn } from '../parse-search';
import type { NewBook } from '../types';

interface ManualBookFormProps {
  initial: Partial<Record<ManualBookField, string>>;
  error: Error | null;
  onSubmit: (book: NewBook, button: string | undefined) => void;
  children: ReactNode;
}

export function ManualBookForm({ initial, error, onSubmit, children }: ManualBookFormProps) {
  const { t } = useTranslation();
  const [isbn, setIsbn] = useState(initial.isbn ?? '');
  const [problem, setProblem] = useState<ManualBookError | null>(null);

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
    <form
      onSubmit={submit}
      onChange={() => setProblem(null)}
      noValidate
      className="mt-6 flex flex-col gap-5"
    >
      <TextField
        label={t('manualBook.bookTitle')}
        name="title"
        defaultValue={initial.title}
        maxLength={300}
        autoComplete="off"
      />
      <TextField
        label={t('manualBook.authors')}
        hint={t('manualBook.authorsHint')}
        name="authors"
        defaultValue={initial.authors}
        autoComplete="off"
      />
      <TextField
        label={t('manualBook.isbn')}
        hint={t('manualBook.isbnHint')}
        name="isbn"
        value={isbn}
        onChange={event => setIsbn(event.target.value)}
        maxLength={30}
        autoComplete="off"
        required={false}
      />
      {isbn.trim() && (
        <>
          <TextField
            label={t('manualBook.publisher')}
            name="publisher"
            defaultValue={initial.publisher}
            maxLength={200}
            autoComplete="off"
            required={false}
          />
          <TextField
            label={t('manualBook.year')}
            name="publishedYear"
            defaultValue={initial.publishedYear}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            required={false}
          />
        </>
      )}

      {problem && (
        <p role="alert" className="text-accent text-sm">
          {t(`manualBook.errors.${problem}`)}
        </p>
      )}
      {error && !problem && <SaveError error={error} isbn={parseIsbn(isbn)} />}

      <div className="flex flex-wrap gap-3">{children}</div>
    </form>
  );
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
