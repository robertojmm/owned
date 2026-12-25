import { useTranslation } from 'react-i18next';
import { Navigate, useLocation, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { useKeptShelves } from '../collection/api';
import { findOnShelves } from '../collection/check-shelves';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import { ProposeBook } from '../curation/components/propose-book';
import { SuggestChange } from '../curation/components/suggest-change';
import { ReadersPanel } from '../reading/components/readers-panel';
import { ReadingPanel } from '../reading/components/reading-panel';
import { ReviewsPanel } from '../reading/components/reviews-panel';
import { useBook } from './api';
import { BookHero } from './components/book-hero';
import { EditBookLink } from './components/edit-book-link';
import { EditionPicker } from './components/edition-picker';
import { KeptBook } from './components/kept-book';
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

  const shelves = useKeptShelves(session.data?.user.id ?? '');
  const kept = id && shelves ? findOnShelves(shelves, { bookId: id }) : undefined;

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', pathname)} replace />;
  }

  const edition = (state as BookPageState | null)?.edition;
  const problem = book.error && !book.isFetching ? getLookupProblem(book.error) : null;
  const title = edition?.title ?? book.data?.title;
  const keptBook = !book.data && kept?.title && problem !== 'notFound' ? kept : undefined;

  return (
    <PageLayout>
      <title>{`${title ?? t('books.book')} · Owned?`}</title>

      {(book.data || keptBook) && session.data && (
        <div className="flex flex-col gap-[18px]">
          {keptBook && <KeptBook userId={session.data.user.id} book={keptBook} bookId={id} />}
          {book.data && (
            <>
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
            </>
          )}
          <ReadingPanel userId={session.data.user.id} bookId={book.data?.id ?? id} />
          {book.data && (
            <>
              <ReadersPanel userId={session.data.user.id} bookId={book.data.id} />
              <ReviewsPanel userId={session.data.user.id} bookId={book.data.id} />
              <EditBookLink book={book.data} />
              <ProposeBook book={book.data} />
              <SuggestChange book={book.data} />
              {!book.data.isManual && (
                <EditionPicker userId={session.data.user.id} bookId={book.data.id} />
              )}
            </>
          )}
        </div>
      )}

      {!book.data && !keptBook && (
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
