import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BackButton } from '../components/back-button';
import { PageLayout } from '../components/page-layout';
import { PendingBooks } from './components/pending-books';

export default function PendingPage() {
  const { t } = useTranslation();
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', '/pending')} replace />;
  }

  return (
    <PageLayout hasDesktopBar>
      <title>{`${t('pendingBooks.title')} · Owned?`}</title>
      <header className="flex h-11 items-center lg:hidden">
        <BackButton fallback="/more" />
      </header>
      <h1 className="mt-2 font-display font-semibold text-[30px] leading-tight lg:mt-0 lg:text-[40px]">
        {t('pendingBooks.title')}
      </h1>
      <p className="mt-1.5 mb-5 text-[15px] text-muted leading-relaxed">{t('pendingBooks.hint')}</p>
      {session.data && <PendingBooks userId={session.data.user.id} />}
    </PageLayout>
  );
}
