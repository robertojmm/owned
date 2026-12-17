import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BookNav } from '../books/components/book-nav';
import { PageLayout } from '../components/page-layout';
import { Shelf } from './components/shelf';
import { ShelfTabs } from './components/shelf-tabs';
import type { ShelfList } from './types';

export default function ShelfPage({ list }: { list: ShelfList }) {
  const { t } = useTranslation();
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/${list}`)} replace />;
  }

  return (
    <PageLayout>
      <title>{`${t(`shelf.${list}`)} · Owned?`}</title>
      <ShelfTabs />
      {session.data && <Shelf key={list} userId={session.data.user.id} list={list} />}
      <BookNav />
    </PageLayout>
  );
}
