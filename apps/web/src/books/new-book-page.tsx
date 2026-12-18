import { useTranslation } from 'react-i18next';
import { Navigate, useLocation } from 'react-router';

import { isAdmin, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BackButton } from '../components/back-button';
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
    <PageLayout hasTabBar={false}>
      <title>{`${t('manualBook.title')} · Owned?`}</title>
      <header className="mb-3 flex h-11 items-center lg:hidden">
        <BackButton />
      </header>
      {session.data && (
        <NewBookForm
          userId={session.data.user.id}
          subtitle={t(
            isAdmin(session.data.user) ? 'manualBook.forEverybody' : 'manualBook.onlyForYou',
          )}
        />
      )}
    </PageLayout>
  );
}
