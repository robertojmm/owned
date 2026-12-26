import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { useKeptShelves } from '../collection/api';
import { findOnShelves } from '../collection/check-shelves';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import { ProposeBook } from '../curation/components/propose-book';
import { SuggestChange } from '../curation/components/suggest-change';
import { useIsOnline } from '../pwa/use-is-online';
import { ReadersPanel } from '../reading/components/readers-panel';
import { ReadingPanel } from '../reading/components/reading-panel';
import { ReviewsPanel } from '../reading/components/reviews-panel';
import { useEdition } from './api';
import { BookHero } from './components/book-hero';
import { EditBookLink } from './components/edit-book-link';
import { EditionInformation } from './components/edition-information';
import { KeptBook } from './components/kept-book';
import { LookupNotice } from './components/lookup-notice';
import { ManualBookCard } from './components/manual-book-link';
import { OtherEditions } from './components/other-editions';
import { getLookupProblem, type LookupProblem } from './lookup-problem';
import { parseIsbn } from './parse-search';

export default function EditionPage() {
  const { t, i18n } = useTranslation();
  const { isbn: text = '' } = useParams();
  const isbn = parseIsbn(text);
  const session = useSession();
  const isOnline = useIsOnline();
  const edition = useEdition(session.data ? isbn : undefined);

  const shelves = useKeptShelves(session.data?.user.id ?? '');
  const found = shelves && isbn ? findOnShelves(shelves, { isbn }) : undefined;

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/books/${text}`)} replace />;
  }

  const problem = getProblem(isbn, edition.error);
  const canRetry = problem === 'unavailable' || problem === 'unexpected';
  const data = edition.data;
  const kept = !data && found?.title && problem !== 'notFound' ? found : undefined;

  return (
    <PageLayout>
      <title>{`${data?.title ?? isbn ?? text} · Owned?`}</title>

      {(data || kept) && session.data && (
        <div className="flex flex-col gap-[18px]">
          {kept && (
            <KeptBook userId={session.data.user.id} book={kept} bookId={kept.bookId} isbn={isbn} />
          )}
          {data && (
            <>
              <BookHero
                title={data.title}
                subtitle={data.subtitle}
                authors={data.book.authors}
                coverUrl={data.coverUrl}
                details={[data.publisher, data.publishedYear]}
              >
                <span className="text-[13px] text-muted tabular-nums">
                  {[
                    `ISBN ${data.isbn}`,
                    data.language && nameLanguage(data.language, i18n.language),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {data.isCoverBorrowed && (
                  <span className="text-[12px] text-muted">{t('books.borrowedCover')}</span>
                )}
              </BookHero>
              {data.book.title !== data.title && (
                <p className="text-muted text-sm">
                  {t('books.originalTitle', { title: data.book.title })}
                </p>
              )}
              <OwnershipPanel
                key={data.isbn}
                userId={session.data.user.id}
                book={{ bookId: data.book.id, isbn: data.isbn }}
                label={data}
              />
              <EditionInformation isbn={data.isbn} />
            </>
          )}
          <ReadingPanel userId={session.data.user.id} bookId={data?.book.id ?? kept?.bookId} />
          {data && (
            <>
              <ReadersPanel userId={session.data.user.id} bookId={data.book.id} />
              <ReviewsPanel userId={session.data.user.id} bookId={data.book.id} />
              <EditBookLink book={data.book} />
              <ProposeBook book={data.book} />
              <SuggestChange book={data.book} edition={data} />
              {!data.book.isManual && (
                <OtherEditions
                  userId={session.data.user.id}
                  bookId={data.book.id}
                  currentIsbn={data.isbn}
                />
              )}
            </>
          )}
        </div>
      )}

      {!data && !kept && problem && !edition.isFetching && (
        <div className="flex flex-col gap-[18px]">
          <header className="flex h-11 items-center">
            <BackButton />
          </header>
          <p className="text-muted text-sm tabular-nums">ISBN {isbn ?? text}</p>
          {isbn && session.data && (
            <OwnershipPanel
              userId={session.data.user.id}
              book={{ isbn }}
              isOnlyForKept={problem === 'notFound'}
            />
          )}
          {isOnline && (
            <LookupNotice
              problem={problem}
              onRetry={canRetry ? () => edition.refetch() : undefined}
            />
          )}
          {isbn && problem === 'notFound' && <ManualBookCard isbn={isbn} />}
        </div>
      )}

      {!data && !kept && (!problem || edition.isFetching) && (
        <>
          <header className="flex h-11 items-center">
            <BackButton />
          </header>
          <p role="status" className="mt-4 text-muted">
            {t('books.looking')}
          </p>
        </>
      )}
    </PageLayout>
  );
}

function getProblem(isbn: string | undefined, error: unknown): LookupProblem | null {
  if (!isbn) {
    return 'wrongIsbn';
  }

  return error ? getLookupProblem(error) : null;
}

function nameLanguage(code: string, displayLanguage: string): string {
  return new Intl.DisplayNames(displayLanguage, { type: 'language' }).of(code) ?? code;
}
