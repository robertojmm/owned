import { type KeyboardEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FIELD_BOX } from '../../components/button-styles';
import { Icon } from '../../components/icon';

interface AuthorsFieldProps {
  initial: string[];
  onChange: (authors: string[]) => void;
}

export function AuthorsField({ initial, onChange }: AuthorsFieldProps) {
  const { t } = useTranslation();
  const id = useId();
  const [authors, setAuthors] = useState(initial);
  const [text, setText] = useState('');
  const all = [...authors, ...(text.trim() ? [text.trim()] : [])];

  const change = (next: string[], nextText: string) => {
    setAuthors(next);
    setText(nextText);
    onChange([...next, ...(nextText.trim() ? [nextText.trim()] : [])]);
  };

  const keep = (value: string) => {
    const parts = value.split(',');
    const pending = parts.pop() ?? '';
    const added = parts.map(part => part.trim()).filter(Boolean);

    change([...authors, ...added], pending);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter' && text.trim()) {
      event.preventDefault();
      change([...authors, text.trim()], '');
    } else if (event.key === 'Backspace' && !text && authors.length > 0) {
      change(authors.slice(0, -1), '');
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-[13px]">
        {t('manualBook.authors')}
      </label>
      <div className={`flex min-h-[50px] flex-wrap gap-1.5 px-1.5 py-1.5 ${FIELD_BOX}`}>
        {authors.map((author, index) => (
          <span
            key={`${author}-${index}`}
            className="inline-flex h-[34px] items-center gap-1 rounded-full bg-raised pr-1.5 pl-3 font-semibold text-sm"
          >
            {author}
            <button
              type="button"
              aria-label={t('manualBook.removeAuthor', { author })}
              className="flex size-6 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink"
              onClick={() =>
                change(
                  authors.filter((_, other) => other !== index),
                  text,
                )
              }
            >
              <Icon name="close" className="size-3.5" strokeWidth={2.2} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          autoComplete="off"
          enterKeyHint="next"
          aria-describedby={`${id}-hint`}
          placeholder={t(
            authors.length > 0 ? 'manualBook.anotherAuthor' : 'manualBook.authorPlaceholder',
          )}
          className="h-[34px] min-w-32 flex-1 bg-transparent px-2 text-base text-ink outline-none placeholder:text-muted"
          onChange={event => keep(event.target.value)}
          onKeyDown={onKeyDown}
        />
      </div>
      <p id={`${id}-hint`} className="sr-only">
        {t('manualBook.authorsHint')}
      </p>
      <input type="hidden" name="authors" value={all.join(', ')} />
    </div>
  );
}
