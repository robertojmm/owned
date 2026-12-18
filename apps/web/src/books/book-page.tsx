import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import { useBook } from './api';
import { BookHero } from './components/book-hero';
import { EditBookLink } from './components/edit-book-link';
import { EditionPicker } from './components/edition-picker';
import { LookupNotice } from './components/lookup-notice';
import { getLookupProblem } from './lookup-problem';
import type { BookKey, EditionDetails } from './types';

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
  const title = edition?.title ?? book.data?.title;

  return (
    <PageLayout>
      <title>{`${title ?? t('books.book')} · Owned?`}</title>

      {book.data && session.data && (
        <div className="flex flex-col gap-[18px]">
          <BookHero
            title={title ?? book.data.title}
            authors={book.data.authors}
            coverUrl={edition?.coverUrl}
            details={[edition?.publisher, edition?.publishedYear]}
          />
          {book.data.title !== title && (
            <p className="text-muted text-sm">
              {t('books.originalTitle', { title: book.data.title })}
            </p>
          )}
          <OwnershipPanel
            userId={session.data.user.id}
            book={{ bookId: book.data.id }}
            label={edition ?? book.data}
            canChooseEdition={!book.data.isManual}
          />
          <EditBookLink book={book.data} />
          {!book.data.isManual && (
            <EditionPicker userId={session.data.user.id} bookId={book.data.id} />
          )}
        </div>
      )}

      {!book.data && (
        <div className="flex flex-col gap-[18px]">
          <header className="flex h-11 items-center">
            <BackButton />
          </header>
          {problem ? (
            <LookupNotice
              problem={problem === 'notFound' ? 'bookNotFound' : problem}
              onRetry={problem === 'notFound' ? undefined : () => book.refetch()}
            />
          ) : (
            <p role="status" className="text-muted">
              {t('books.looking')}
            </p>
          )}
        </div>
      )}
    </PageLayout>
  );
}
