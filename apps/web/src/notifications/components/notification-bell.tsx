import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Icon } from '../../components/icon';
import { useCanBeNotified, useUnreadNotifications } from '../api';

export function NotificationBell() {
  const { t } = useTranslation();
  const canBeNotified = useCanBeNotified();
  const count = useUnreadNotifications().data?.count ?? 0;

  if (!canBeNotified) {
    return null;
  }

  return (
    <Link
      to="/notifications"
      aria-label={count ? t('notifications.bellUnread', { count }) : t('notifications.title')}
      className="relative inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-ink/10"
    >
      <Icon name="bell" />
      {count > 0 && (
        <span className="absolute top-1.5 right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 font-semibold text-[11px] text-surface-deep tabular-nums">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
