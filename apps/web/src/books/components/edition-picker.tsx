import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useCheck } from '../../collection/api';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { StatusBadge } from '../../components/status-badge';
import { useEditions } from '../api';
import { getLookupProblem } from '../lookup-problem';
import type { EditionOption } from '../types';
import { LookupNotice } from './lookup-notice';

interface EditionPickerProps {
  userId: string;
  bookId: string;
  currentIsbn?: string;
}

export function EditionPicker({ userId, bookId, currentIsbn }: EditionPickerProps) {
  const { t, i18n } = useTranslation();
  const [areAllShown, setAreAllShown] = useState(false);
  const check = useCheck(userId, { bookId });
  const editions = useEditions(bookId, i18n.resolvedLanguage ?? 'en', true);

  if (editions.isFetching && !editions.data) {
    return (
      <p role="status" className="text-muted text-sm">
        {t('books.lookingForEditions')}
      </p>
    );
  }
  if (editions.isError) {
    return (
      <LookupNotice problem={getLookupProblem(editions.error)} onRetry={() => editions.refetch()} />
    );
  }

  const options = editions.data ?? [];
  const inLanguage = options.filter(({ isInLanguage }) => isInLanguage);
  const shown = areAllShown ? options : inLanguage;
  const hiddenCount = options.length - shown.length;
  const ownedIsbns = new Set(check.data?.ownedBooks.map(({ isbn }) => isbn));

  return (
    <section>
      <h2 className="mb-1 font-display font-medium text-xl">
        {t(areAllShown ? 'books.allEditions' : 'books.editionsInLanguage')}
      </h2>
      {shown.length === 0 && <p className="mt-2 text-muted text-sm">{t('books.noEditions')}</p>}
      <ul>
        {shown.map(option => (
          <Option
            key={option.isbn}
            option={option}
            isOwned={ownedIsbns.has(option.isbn)}
            isCurrent={option.isbn === currentIsbn}
          />
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          className={`mt-3 ${SMALL_OTHER_BUTTON}`}
          onClick={() => setAreAllShown(true)}
        >
          {t('books.showOtherEditions', { count: hiddenCount })}
        </button>
      )}
    </section>
  );
}

interface OptionProps {
  option: EditionOption;
  isOwned: boolean;
  isCurrent: boolean;
}

function Option({ option, isOwned, isCurrent }: OptionProps) {
  const { t } = useTranslation();
  const name = [option.publisher ?? option.title, option.subtitle].filter(Boolean).join(', ');

  return (
    <li className="border-line border-t">
      <Link
        to={`/books/${option.isbn}`}
        aria-current={isCurrent ? 'page' : undefined}
        className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3.5 hover:bg-ink/5"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className={`font-semibold text-[15px] ${isCurrent ? 'text-accent' : ''}`}>
            {name}
          </span>
          <span className="text-[13px] text-muted tabular-nums">ISBN {option.isbn}</span>
        </span>
        {isOwned ? (
          <StatusBadge tone="owned" icon="check">
            {t('books.ownedEdition')}
          </StatusBadge>
        ) : (
          option.publishedYear && (
            <span className="text-[13px] text-muted tabular-nums">{option.publishedYear}</span>
          )
        )}
      </Link>
    </li>
  );
}
