import { type FormEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { parseSearch } from '../parse-search';

const MAX_TEXT_LENGTH = 200;

export function SearchForm({ initialText }: { initialText: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const [error, setError] = useState<'wrongIsbn' | 'tooShort' | null>(null);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseSearch(String(new FormData(event.currentTarget).get('q')));

    if (parsed.type === 'isbn') {
      setError(null);
      navigate(`/books/${parsed.isbn}`);
    } else if (parsed.type === 'text') {
      setError(null);
      navigate(`/?${new URLSearchParams({ q: parsed.text })}`);
    } else {
      setError(parsed.type);
    }
  };

  return (
    <search>
      <form onSubmit={search} noValidate>
        <label htmlFor={id} className="mb-2 block font-display text-3xl">
          {t('books.searchTitle')}
        </label>
        <div className="flex gap-2">
          <input
            key={initialText}
            id={id}
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={MAX_TEXT_LENGTH}
            defaultValue={initialText}
            placeholder={t('books.searchPlaceholder')}
            aria-invalid={error !== null}
            aria-describedby={error ? `${id}-error` : undefined}
            className="min-w-0 flex-1 rounded-full border border-ink/25 bg-surface-deep/70 px-5 py-3 text-ink outline-accent placeholder:text-ink/50 focus:border-accent focus:outline-2"
            onChange={() => setError(null)}
          />
          <button
            type="submit"
            className="cursor-pointer rounded-full bg-accent px-6 py-3 font-semibold text-surface-deep shadow hover:brightness-110"
          >
            {t('books.search')}
          </button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 px-5 text-accent text-sm">
            {t(`books.${error}`)}
          </p>
        )}
      </form>
    </search>
  );
}
