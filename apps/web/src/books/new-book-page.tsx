import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';

import { isAdmin, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { PageLayout } from '../components/page-layout';
import { NewBookForm } from './components/new-book-form';

export default function NewBookPage() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `${pathname}${search}`)} replace />;
  }

  return (
    <PageLayout>
      <title>{`${t('manualBook.title')} · Owned?`}</title>
      <h1 className="font-display text-3xl">{t('manualBook.title')}</h1>
      {session.data && (
        <>
          <p className="mt-2 text-ink/75">
            {t(isAdmin(session.data.user) ? 'manualBook.forEverybody' : 'manualBook.onlyForYou')}
          </p>
          <NewBookForm userId={session.data.user.id} />
        </>
      )}
    </PageLayout>
  );
}
