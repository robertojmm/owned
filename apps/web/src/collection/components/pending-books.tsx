import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ManualBookLink } from '../../books/components/manual-book-link';
import { usePendingBooks, usePendingCompletion } from '../api';

export function PendingBooks({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const pending = usePendingBooks(userId);
  const books = pending.data ?? [];
  const completion = usePendingCompletion(userId, books);
  const unknownIsbns = new Set(completion.data?.unknownIsbns);

  if (books.length === 0) {
    return null;
  }

  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl">{t('pendingBooks.title')}</h2>
      <p role="status" className="mt-1 text-ink/75 text-sm">
        {t(completion.isFetching ? 'pendingBooks.completing' : 'pendingBooks.hint')}
      </p>
      <ul className="mt-2 divide-y divide-ink/10">
        {books.map(({ id, isbn, list }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div>
              <Link
                to={`/books/${isbn}`}
                className="font-semibold tabular-nums underline underline-offset-4"
              >
                ISBN {isbn}
              </Link>
              <p className="text-ink/60 text-sm">
                {t(`pendingBooks.${list}`)}
                {unknownIsbns.has(isbn) && ` · ${t('pendingBooks.unknown')}`}
              </p>
            </div>
            {unknownIsbns.has(isbn) && <ManualBookLink isbn={isbn} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
