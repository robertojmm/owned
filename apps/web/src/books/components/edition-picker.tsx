import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useCheck } from '../../collection/api';
import { useEditions } from '../api';
import { getLookupProblem } from '../lookup-problem';
import type { EditionOption } from '../types';
import { BookCover } from './book-cover';
import { LookupNotice } from './lookup-notice';

const BUTTON =
  'mt-6 cursor-pointer rounded-full border border-ink/40 px-5 py-2.5 font-semibold hover:bg-ink/10';

interface EditionPickerProps {
  userId: string;
  bookId: string;
}

export function EditionPicker({ userId, bookId }: EditionPickerProps) {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [areAllShown, setAreAllShown] = useState(false);
  const check = useCheck(userId, { bookId });
  const editions = useEditions(bookId, i18n.resolvedLanguage ?? 'en', isOpen);

  if (!isOpen) {
    return (
      <button type="button" className={BUTTON} onClick={() => setIsOpen(true)}>
        {t('books.chooseEdition')}
      </button>
    );
  }
  if (editions.isFetching) {
    return (
      <p role="status" className="mt-6 text-ink/75">
        {t('books.lookingForEditions')}
      </p>
    );
  }
  if (editions.isError) {
    return (
      <div className="mt-6">
        <LookupNotice
          problem={getLookupProblem(editions.error)}
          onRetry={() => editions.refetch()}
        />
      </div>
    );
  }

  const options = editions.data ?? [];
  const inLanguage = options.filter(({ isInLanguage }) => isInLanguage);
  const shown = areAllShown ? options : inLanguage;
  const hiddenCount = options.length - shown.length;
  const ownedIsbns = new Set(check.data?.ownedBooks.map(({ isbn }) => isbn));

  return (
    <section className="mt-8">
      <h2 className="font-display text-2xl">{t('books.editions')}</h2>
      <p className="mt-1 text-ink/75 text-sm">
        {t(shown.length > 0 ? 'books.editionsHint' : 'books.noEditions')}
      </p>
      <ul className="mt-2 divide-y divide-ink/10">
        {shown.map(option => (
          <Option key={option.isbn} option={option} isOwned={ownedIsbns.has(option.isbn)} />
        ))}
      </ul>
      {hiddenCount > 0 && (
        <button type="button" className={BUTTON} onClick={() => setAreAllShown(true)}>
          {t('books.showOtherEditions', { count: hiddenCount })}
        </button>
      )}
    </section>
  );
}

function Option({ option, isOwned }: { option: EditionOption; isOwned: boolean }) {
  const { t } = useTranslation();
  const details = [option.publisher, option.publishedYear, option.isbn].filter(Boolean);

  return (
    <li>
      <Link
        to={`/books/${option.isbn}`}
        className="-mx-3 flex gap-4 rounded-xl px-3 py-3 hover:bg-ink/5"
      >
        <BookCover url={option.coverUrl} title={option.title} className="w-12" />
        <span className="min-w-0">
          <span className="block font-semibold">{option.title}</span>
          {option.subtitle && <span className="block text-ink/80 text-sm">{option.subtitle}</span>}
          <span className="block text-ink/60 text-sm tabular-nums">{details.join(' · ')}</span>
          {isOwned && (
            <span className="block font-semibold text-accent text-sm">
              {t('books.ownedEdition')}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}
