import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import { Notice } from '../../components/notice';
import { usePendingBooks } from '../api';

export function PendingBooks({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const pending = usePendingBooks(userId);
  const books = pending.data ?? [];

  if (pending.isError && !pending.data) {
    return (
      <Notice
        title={t('shelf.failed')}
        hint={t('books.problems.unexpected.hint')}
        onRetry={() => pending.refetch()}
      />
    );
  }
  if (pending.isPending) {
    return (
      <p role="status" className="text-muted">
        {t('shelf.loading')}
      </p>
    );
  }
  if (books.length === 0) {
    return <p role="status">{t('pendingBooks.none')}</p>;
  }

  return (
    <ul>
      {books.map(({ id, isbn, list }) => (
        <li key={id} className="border-line border-t">
          <Link
            to={`/books/${isbn}`}
            className="-mx-2 flex items-center gap-3.5 rounded-xl px-2 py-3.5 hover:bg-ink/5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-line border-dashed text-other">
              <Icon name="clock" />
            </span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="font-semibold text-[15px] tabular-nums">ISBN {isbn}</span>
              <span className="text-[13px] text-muted">{t(`pendingBooks.${list}`)}</span>
            </span>
            <Icon name="chevron" className="size-[18px] text-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
