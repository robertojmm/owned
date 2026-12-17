import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { BookNav } from '../books/components/book-nav';
import { PageLayout } from '../components/page-layout';
import { Shelf } from './components/shelf';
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
      <h1 className="mb-6 font-display text-3xl">{t(`shelf.${list}`)}</h1>
      {session.data && <Shelf key={list} userId={session.data.user.id} list={list} />}
      <BookNav />
    </PageLayout>
  );
}
