import { type FormEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { FIELD_INPUT, ROUND_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { parseSearch } from '../parse-search';

const MAX_TEXT_LENGTH = 200;

export function SearchForm({
  initialText,
  placeholder,
}: {
  initialText: string;
  placeholder?: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const id = useId();
  const [text, setText] = useState(initialText);
  const [error, setError] = useState<'wrongIsbn' | 'tooShort' | null>(null);

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseSearch(text);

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
        <div
          className={`flex h-[52px] items-center gap-2.5 rounded-2xl border bg-surface pr-1.5 pl-4 focus-within:border-accent ${
            initialText ? 'border-accent' : 'border-line'
          }`}
        >
          <Icon name="search" className="size-5 text-muted" />
          <input
            id={id}
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            maxLength={MAX_TEXT_LENGTH}
            value={text}
            placeholder={placeholder ?? t('books.searchPlaceholder')}
            aria-label={t('books.searchTitle')}
            aria-invalid={error !== null}
            aria-describedby={error ? `${id}-error` : undefined}
            className={`${FIELD_INPUT} [&::-webkit-search-cancel-button]:hidden`}
            onChange={event => {
              setText(event.target.value);
              setError(null);
            }}
          />
          {text && (
            <button
              type="button"
              aria-label={t('books.clearSearch')}
              className={`${ROUND_BUTTON} text-muted`}
              onClick={() => {
                setText('');
                setError(null);

                if (initialText) {
                  navigate('/');
                }
              }}
            >
              <Icon name="close" />
            </button>
          )}
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="mt-2 px-4 text-accent text-sm">
            {t(`books.${error}`)}
          </p>
        )}
      </form>
    </search>
  );
}
