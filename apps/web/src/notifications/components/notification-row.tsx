import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { timeAgo } from '../../admin/time-ago';
import { Icon, type IconName } from '../../components/icon';
import { Avatar } from '../../profile/components/avatar';
import type { AppNotification } from '../types';

const ICONS: Record<AppNotification['kind'], IconName> = {
  follow: 'user',
  helpful: 'check',
  goal: 'books',
  'review-removed': 'shield',
  reports: 'shield',
  suggestions: 'review',
  'suggestion-accepted': 'check',
  'suggestion-edited': 'check',
  'suggestion-rejected': 'close',
  'book-shared': 'share',
  'share-rejected': 'close',
};

export function notificationPath(notification: AppNotification): string {
  switch (notification.kind) {
    case 'follow':
      return notification.actor ? `/u/${notification.actor.username}` : '/profile';
    case 'reports':
      return '/admin?tab=reports';
    case 'suggestions':
      return '/review';
    case 'goal':
      return '/';
    case 'review-removed':
      return '/legal#moderation';
    default:
      return notification.book ? `/books/by-id/${notification.book.id}` : '/notifications';
  }
}

export function NotificationRow({
  notification,
  now,
}: {
  notification: AppNotification;
  now: Date;
}) {
  const { t, i18n } = useTranslation();
  const { kind, count, actor, book, year, rule, explanation, isRead, at } = notification;
  const title = book?.title ?? '';
  const text = {
    follow: actor
      ? t('notifications.kinds.follow', { name: actor.name })
      : t('notifications.kinds.followPrivate'),
    helpful: t('notifications.kinds.helpful', { count, title }),
    goal: t('notifications.kinds.goal', { year }),
    'review-removed': t('notifications.kinds.reviewRemoved', { title }),
    reports: t('notifications.kinds.reports', { count }),
    suggestions: t('notifications.kinds.suggestions', { count }),
    'suggestion-accepted': t('notifications.kinds.suggestionAccepted', { title }),
    'suggestion-edited': t('notifications.kinds.suggestionEdited', { title }),
    'suggestion-rejected': t('notifications.kinds.suggestionRejected', { title }),
    'book-shared': t('notifications.kinds.bookShared', { title }),
    'share-rejected': t('notifications.kinds.shareRejected', { title }),
  }[kind];

  return (
    <li>
      <Link
        to={notificationPath(notification)}
        className={`flex items-start gap-3 rounded-[18px] border p-3.5 hover:bg-raised ${
          isRead ? 'border-line bg-surface' : 'border-accent/35 bg-accent/6'
        }`}
      >
        {actor ? (
          <Avatar avatar={actor.avatar} name={actor.name} className="size-10 text-base" />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-raised text-muted">
            <Icon name={ICONS[kind]} className="size-5" />
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[15px] leading-snug">{text}</span>
          {kind === 'review-removed' && (
            <>
              {rule && (
                <span className="text-sm leading-snug">
                  {t('notifications.removed.rule', { rule: lowerFirst(t(`legal.rules.${rule}`)) })}
                </span>
              )}
              {explanation && (
                <span className="text-muted text-sm leading-snug">
                  {t('notifications.removed.explanation', { explanation })}
                </span>
              )}
              <span className="text-accent text-sm">{t('notifications.removed.appeal')}</span>
            </>
          )}
          {(kind === 'suggestion-rejected' || kind === 'share-rejected') && explanation && (
            <span className="text-muted text-sm leading-snug">
              {t('notifications.removed.explanation', { explanation })}
            </span>
          )}
          <span className="text-[13px] text-muted">{timeAgo(at, now, i18n.resolvedLanguage)}</span>
        </span>
        {!isRead && (
          <span className="mt-2 size-2.5 shrink-0 rounded-full bg-accent">
            <span className="sr-only">{t('notifications.unread')}</span>
          </span>
        )}
      </Link>
    </li>
  );
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
