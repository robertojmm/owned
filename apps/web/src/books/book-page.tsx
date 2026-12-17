import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { OwnershipPanel } from '../collection/components/ownership-panel';
import { PageLayout } from '../components/page-layout';
import { useEdition } from './api';
import { BookCover } from './components/book-cover';
import { LookupNotice } from './components/lookup-notice';
import { getLookupProblem, type LookupProblem } from './lookup-problem';
import { parseIsbn } from './parse-search';
import type { Edition } from './types';

export default function BookPage() {
  const { t } = useTranslation();
  const { isbn: text = '' } = useParams();
  const isbn = parseIsbn(text);
  const session = useSession();
  const edition = useEdition(session.data ? isbn : undefined);

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/books/${text}`)} replace />;
  }

  const problem = getProblem(isbn, edition.error);
  const canRetry = problem === 'unavailable' || problem === 'unexpected';

  return (
    <PageLayout>
      <title>{`${edition.data?.title ?? isbn ?? text} · Owned?`}</title>

      {edition.data && session.data && (
        <>
          <OwnershipPanel
            key={edition.data.isbn}
            userId={session.data.user.id}
            book={{ bookId: edition.data.book.id, isbn: edition.data.isbn }}
          />
          <EditionDetails edition={edition.data} />
        </>
      )}

      {!edition.data && problem && !edition.isFetching && (
        <>
          <p className="mb-3 text-ink/60 text-sm tabular-nums">ISBN {isbn ?? text}</p>
          <LookupNotice
            problem={problem}
            onRetry={canRetry ? () => edition.refetch() : undefined}
          />
        </>
      )}

      {!edition.data && (!problem || edition.isFetching) && (
        <p role="status" className="text-ink/75">
          {t('books.looking')}
        </p>
      )}

      <nav className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link
          to="/scan"
          className="rounded-full border border-ink/40 px-6 py-3 font-semibold hover:bg-ink/10"
        >
          {t('scanner.scanAnother')}
        </Link>
        <Link to="/" className="text-accent underline underline-offset-4">
          {t('books.searchAnother')}
        </Link>
      </nav>
    </PageLayout>
  );
}

function getProblem(isbn: string | undefined, error: unknown): LookupProblem | null {
  if (!isbn) {
    return 'wrongIsbn';
  }

  return error ? getLookupProblem(error) : null;
}

function EditionDetails({ edition }: { edition: Edition }) {
  const { t, i18n } = useTranslation();
  const { book } = edition;
  const details = [
    [t('books.publisher'), edition.publisher],
    [t('books.year'), edition.publishedYear],
    [t('books.language'), edition.language && nameLanguage(edition.language, i18n.language)],
    ['ISBN', edition.isbn],
  ].filter(([, value]) => value);

  return (
    <article className="flex flex-col gap-6 sm:flex-row">
      <BookCover url={edition.coverUrl} title={edition.title} className="w-40" />
      <div className="min-w-0">
        <h1 className="font-display text-3xl">{edition.title}</h1>
        {edition.subtitle && <p className="mt-1 text-ink/80 text-lg">{edition.subtitle}</p>}
        {book.authors.length > 0 && <p className="mt-2 text-lg">{book.authors.join(', ')}</p>}
        {book.title !== edition.title && (
          <p className="mt-1 text-ink/60 text-sm">
            {t('books.originalTitle', { title: book.title })}
          </p>
        )}
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-ink/60">{label}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

function nameLanguage(code: string, displayLanguage: string): string {
  return new Intl.DisplayNames(displayLanguage, { type: 'language' }).of(code) ?? code;
}
