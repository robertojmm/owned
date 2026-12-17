import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { PageLayout } from '../components/page-layout';
import { useBook, useEditions } from './api';
import { EditBookForm } from './components/edit-book-form';
import { LookupNotice } from './components/lookup-notice';
import { RemoveBook } from './components/remove-book';
import { getLookupProblem } from './lookup-problem';

export default function EditBookPage() {
  const { t, i18n } = useTranslation();
  const { id = '' } = useParams();
  const session = useSession();
  const book = useBook({ id }, Boolean(session.data));
  const isEditable = book.data?.isEditable === true;
  const editions = useEditions(id, i18n.resolvedLanguage ?? 'en', isEditable);

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/books/by-id/${id}/edit`)} replace />;
  }
  if (book.data && !isEditable) {
    return <Navigate to={`/books/by-id/${id}`} replace />;
  }

  const failed = [book, editions].find(query => query.isError && !query.isFetching);
  const problem = failed && getLookupProblem(failed.error);

  return (
    <PageLayout>
      <title>{`${t('manualBook.editTitle')} · Owned?`}</title>
      <h1 className="font-display text-3xl">{t('manualBook.editTitle')}</h1>
      {book.data && editions.data && session.data && (
        <>
          <EditBookForm userId={session.data.user.id} book={book.data} edition={editions.data[0]} />
          <RemoveBook userId={session.data.user.id} bookId={id} />
        </>
      )}
      {failed && problem && (
        <div className="mt-6">
          <LookupNotice
            problem={problem === 'notFound' ? 'bookNotFound' : problem}
            onRetry={problem === 'notFound' ? undefined : () => failed.refetch()}
          />
        </div>
      )}
    </PageLayout>
  );
}
