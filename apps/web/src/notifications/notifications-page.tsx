import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';

import { isDemo, useSession } from '../auth/auth-client';
import { BackButton } from '../components/back-button';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { useMarkNotificationsRead, useNotifications } from './api';
import { NotificationRow } from './components/notification-row';

export default function NotificationsPage() {
  const { t } = useTranslation();
  const session = useSession();

  if (!session.isPending && (!session.data || isDemo(session.data.user))) {
    return <Navigate to="/" replace />;
  }

  return (
    <PageLayout>
      <title>{`${t('notifications.title')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback="/" />
      </header>
      <h1 className="mt-3 font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('notifications.title')}
      </h1>
      {session.data && <Inbox />}
    </PageLayout>
  );
}

function Inbox() {
  const { t } = useTranslation();
  const notifications = useNotifications();
  const markRead = useMarkNotificationsRead();
  const [now] = useState(() => new Date());
  const unreadCount = notifications.data?.unreadCount ?? 0;
  const { mutate } = markRead;

  useEffect(() => {
    if (unreadCount > 0) {
      mutate();
    }
  }, [unreadCount, mutate]);

  if (notifications.isPending) {
    return (
      <p role="status" className="mt-5 text-muted">
        {t('notifications.loading')}
      </p>
    );
  }
  if (notifications.isError) {
    return (
      <div className="mt-5">
        <Notice
          title={t('notifications.problem.title')}
          hint={t('notifications.problem.hint')}
          onRetry={() => notifications.refetch()}
        />
      </div>
    );
  }
  if (notifications.data.items.length === 0) {
    return (
      <p className="mt-5 rounded-[20px] border border-line border-dashed bg-surface p-4 text-muted text-sm leading-relaxed">
        {t('notifications.empty')}
      </p>
    );
  }

  return (
    <ul className="mt-5 flex flex-col gap-2.5">
      {notifications.data.items.map(notification => (
        <NotificationRow key={notification.id} notification={notification} now={now} />
      ))}
    </ul>
  );
}
