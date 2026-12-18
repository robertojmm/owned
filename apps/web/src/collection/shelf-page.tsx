import { Navigate } from 'react-router';

import { useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { PageLayout } from '../components/page-layout';
import { Shelf } from './components/shelf';
import type { ShelfList } from './types';

export default function ShelfPage({ list }: { list: ShelfList }) {
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', `/${list}`)} replace />;
  }

  return (
    <PageLayout isWide={list === 'owned'} hasDesktopBar>
      {session.data && <Shelf key={list} userId={session.data.user.id} list={list} />}
    </PageLayout>
  );
}
