import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import { useEdition } from './api';
import { BookHero } from './components/book-hero';
import { EditBookLink } from './components/edit-book-link';
import { EditionPicker } from './components/edition-picker';
import { LookupNotice } from './components/lookup-notice';
import { ManualBookCard } from './components/manual-book-link';
import { getLookupProblem, type LookupProblem } from './lookup-problem';
import { parseIsbn } from './parse-search';

export default function EditionPage() {
  const { t, i18n } = useTranslation();
  const { isbn: text = '' } = useParams();
  const isbn = parseIsbn(text);
  const session = useSession();
  const edition = useEdition(session.data ? isbn : undefined);

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/books/${text}`)} replace />;
  }

  const problem = getProblem(isbn, edition.error);
  const canRetry = problem === 'unavailable' || problem === 'unexpected';
  const data = edition.data;

  return (
    <PageLayout>
      <title>{`${data?.title ?? isbn ?? text} · Owned?`}</title>

      {data && session.data && (
        <div className="flex flex-col gap-[18px]">
          <BookHero
            title={data.title}
            subtitle={data.subtitle}
            authors={data.book.authors}
            coverUrl={data.coverUrl}
            details={[data.publisher, data.publishedYear]}
          >
            <span className="text-[13px] text-muted tabular-nums">
              {[`ISBN ${data.isbn}`, data.language && nameLanguage(data.language, i18n.language)]
                .filter(Boolean)
                .join(' · ')}
            </span>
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
          <EditBookLink book={data.book} />
          {!data.book.isManual && (
            <EditionPicker
              userId={session.data.user.id}
              bookId={data.book.id}
              currentIsbn={data.isbn}
            />
          )}
        </div>
      )}

      {!data && problem && !edition.isFetching && (
        <div className="flex flex-col gap-[18px]">
          <header className="flex h-11 items-center">
            <BackButton />
          </header>
          <p className="text-muted text-sm tabular-nums">ISBN {isbn ?? text}</p>
          {isbn && session.data && (
            <OwnershipPanel
              userId={session.data.user.id}
              book={{ isbn }}
              isOnlyForKept={problem !== 'unavailable'}
            />
          )}
          <LookupNotice
            problem={problem}
            onRetry={canRetry ? () => edition.refetch() : undefined}
          />
          {isbn && problem === 'notFound' && <ManualBookCard isbn={isbn} />}
        </div>
      )}

      {!data && (!problem || edition.isFetching) && (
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
