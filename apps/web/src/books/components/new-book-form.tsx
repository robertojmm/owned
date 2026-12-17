import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { ApiError } from '../../api/client';
import { useChangeCollection } from '../../collection/api';
import { TextField } from '../../components/text-field';
import { addBook } from '../api';
import { type ManualBookError, parseManualBook } from '../parse-manual-book';
import { parseIsbn } from '../parse-search';
import type { NewBook } from '../types';

const BUTTON = 'cursor-pointer rounded-full px-5 py-2.5 font-semibold disabled:opacity-60';

type Intent = 'own' | 'want';

export function NewBookForm({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [isbn, setIsbn] = useState(searchParams.get('isbn') ?? '');
  const [error, setError] = useState<ManualBookError | null>(null);
  const change = useChangeCollection(userId);

  const save = useMutation({
    mutationFn: async ({ book, intent }: { book: NewBook; intent: Intent }) => {
      const { id } = await addBook(book);
      const isbn = book.edition?.isbn;

      queryClient.removeQueries({ queryKey: ['edition', isbn] });
      queryClient.removeQueries({ queryKey: ['book-search'] });
      await change.mutateAsync({ type: intent, bookId: id, isbn }).catch(() => undefined);

      return isbn ? `/books/${isbn}` : `/books/by-id/${id}`;
    },
    onSuccess: path => navigate(path, { replace: true }),
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const { submitter } = event.nativeEvent as SubmitEvent;
    const intent = submitter instanceof HTMLButtonElement && submitter.value === 'want';
    const fields = new FormData(event.currentTarget);
    const parsed = parseManualBook(field => String(fields.get(field) ?? ''));

    save.reset();

    if ('error' in parsed) {
      setError(parsed.error);
      return;
    }

    setError(null);
    save.mutate({ book: parsed.book, intent: intent ? 'want' : 'own' });
  };

  return (
    <form
      onSubmit={submit}
      onChange={() => setError(null)}
      noValidate
      className="mt-6 flex flex-col gap-5"
    >
      <TextField
        label={t('manualBook.bookTitle')}
        name="title"
        defaultValue={searchParams.get('title') ?? ''}
        maxLength={300}
        autoComplete="off"
      />
      <TextField
        label={t('manualBook.authors')}
        hint={t('manualBook.authorsHint')}
        name="authors"
        maxLength={200}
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
            maxLength={200}
            autoComplete="off"
            required={false}
          />
          <TextField
            label={t('manualBook.year')}
            name="publishedYear"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            required={false}
          />
        </>
      )}

      {error && (
        <p role="alert" className="text-accent text-sm">
          {t(`manualBook.errors.${error}`)}
        </p>
      )}
      {save.isError && <SaveError error={save.error} isbn={parseIsbn(isbn)} />}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          value="own"
          disabled={save.isPending}
          className={`${BUTTON} bg-accent text-surface-deep shadow hover:brightness-110`}
        >
          {t('collection.own')}
        </button>
        <button
          type="submit"
          value="want"
          disabled={save.isPending}
          className={`${BUTTON} border border-ink/40 hover:bg-ink/10`}
        >
          {t('collection.want')}
        </button>
      </div>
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
