import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { usePendingBooks } from '../api';

const SHOWN_BOOKS = 20;

export function PendingBooks({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const pending = usePendingBooks(userId);
  const books = pending.data ?? [];

  if (books.length === 0) {
    return null;
  }

  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl">{t('pendingBooks.title')}</h2>
      <p className="mt-1 text-ink/75 text-sm">{t('pendingBooks.hint')}</p>
      <ul className="mt-2 divide-y divide-ink/10">
        {books.slice(0, SHOWN_BOOKS).map(({ id, isbn, list }) => (
          <li key={id} className="py-4">
            <Link
              to={`/books/${isbn}`}
              className="font-semibold tabular-nums underline underline-offset-4"
            >
              ISBN {isbn}
            </Link>
            <p className="text-ink/60 text-sm">{t(`pendingBooks.${list}`)}</p>
          </li>
        ))}
      </ul>
      {books.length > SHOWN_BOOKS && (
        <p className="mt-2 text-ink/60 text-sm">
          {t('pendingBooks.more', { count: books.length - SHOWN_BOOKS })}
        </p>
      )}
    </section>
  );
}
