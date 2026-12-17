import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { PageLayout } from '../components/page-layout';
import { useBook } from './api';
import { BookCover } from './components/book-cover';
import { BookNav } from './components/book-nav';
import { EditBookLink } from './components/edit-book-link';
import { EditionPicker } from './components/edition-picker';
import { LookupNotice } from './components/lookup-notice';
import { getLookupProblem } from './lookup-problem';
import type { Book, BookKey, EditionDetails } from './types';

export interface BookPageState {
  edition?: EditionDetails;
}

export default function BookPage() {
  const { t } = useTranslation();
  const { id, provider = '', bookId = '' } = useParams();
  const { pathname, state } = useLocation();
  const session = useSession();
  const key: BookKey = id ? { id } : { provider, bookId };
  const book = useBook(key, Boolean(session.data));

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', pathname)} replace />;
  }

  const edition = (state as BookPageState | null)?.edition;
  const problem = book.error && !book.isFetching ? getLookupProblem(book.error) : null;

  return (
    <PageLayout>
      <title>{`${edition?.title ?? book.data?.title ?? t('books.book')} · Owned?`}</title>

      {book.data && session.data && (
        <>
          <OwnershipPanel
            userId={session.data.user.id}
            book={{ bookId: book.data.id }}
            label={edition ?? book.data}
            canChooseEdition={!book.data.isManual}
          />
          <BookDetails book={book.data} edition={edition} />
          <EditBookLink book={book.data} />
          {!book.data.isManual && (
            <EditionPicker userId={session.data.user.id} bookId={book.data.id} />
          )}
        </>
      )}

      {!book.data &&
        (problem ? (
          <LookupNotice
            problem={problem === 'notFound' ? 'bookNotFound' : problem}
            onRetry={problem === 'notFound' ? undefined : () => book.refetch()}
          />
        ) : (
          <p role="status" className="text-ink/75">
            {t('books.looking')}
          </p>
        ))}

      <BookNav />
    </PageLayout>
  );
}

function BookDetails({ book, edition }: { book: Book; edition?: EditionDetails }) {
  const { t } = useTranslation();
  const title = edition?.title ?? book.title;

  return (
    <article className="flex gap-5">
      <BookCover url={edition?.coverUrl} title={title} className="w-28" />
      <div className="min-w-0">
        <h1 className="font-display text-3xl">{title}</h1>
        {book.authors.length > 0 && <p className="mt-2 text-lg">{book.authors.join(', ')}</p>}
        {book.title !== title && (
          <p className="mt-1 text-ink/60 text-sm">
            {t('books.originalTitle', { title: book.title })}
          </p>
        )}
      </div>
    </article>
  );
}
