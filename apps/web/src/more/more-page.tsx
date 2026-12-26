import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';

import { usePendingReports } from '../admin/api';
import { canCurate, isAdmin, isDemo, nameOf, signOut, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { CountPill } from '../components/count-pill';
import { Icon, type IconName } from '../components/icon';
import { PageLayout } from '../components/page-layout';
import { usePendingSuggestions } from '../curation/api';
import { LanguagePicker } from '../i18n/language-picker';
import { useCounts } from '../navigation/use-counts';
import { useCanBeNotified, useUnreadNotifications } from '../notifications/api';
import { ReaderAvatar } from '../profile/components/avatar';
import { InstallRow } from '../pwa/install-row';
import { useIsOnline } from '../pwa/use-is-online';
import { useSyncStatus } from '../sync/use-sync-status';

const ROW = 'flex min-h-14 w-full items-center gap-3.5 px-4 text-left text-base';
const GROUP =
  'flex flex-col divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-surface';

export default function MorePage() {
  const { t } = useTranslation();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const session = useSession();
  const counts = useCounts();
  const canBeNotified = useCanBeNotified();
  const unread = useUnreadNotifications().data?.count;
  const isOnline = useIsOnline();
  const [isWarned, setIsWarned] = useState(false);
  const pendingReports = usePendingReports(Boolean(session.data && isAdmin(session.data.user))).data
    ?.count;
  const pendingSuggestions = usePendingSuggestions(
    Boolean(session.data && canCurate(session.data.user)),
  ).data?.count;
  const unsentCount = useSyncStatus(session.data?.user.id ?? '').unsent.length;

  if (!session.isPending && !session.data) {
    return <Navigate to={isSigningOut ? '/' : withNextPath('/sign-in', '/more')} replace />;
  }

  const user = session.data?.user;
  const username = nameOf(user);

  return (
    <PageLayout hasDesktopBar>
      <title>{`${t('more.title')} · Owned?`}</title>
      <h1 className="font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('more.title')}
      </h1>
      <div className="mt-5 flex flex-col gap-4">
        <Link
          to="/profile"
          className="flex items-center gap-3.5 rounded-[20px] border border-line bg-surface p-4 hover:bg-raised"
        >
          {user && <ReaderAvatar userId={user.id} name={username} className="size-12 text-xl" />}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate font-semibold text-[17px]">{username}</span>
            {counts.owned !== undefined && counts.wanted !== undefined && (
              <span className="text-muted text-sm">
                {[
                  t('shelf.count', { count: counts.owned }),
                  t('more.wishes', { count: counts.wanted }),
                ].join(' · ')}
              </span>
            )}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-muted text-sm">
            {t('more.profile')}
            <Icon name="chevron" className="size-[18px]" />
          </span>
        </Link>

        <nav aria-label={t('more.title')} className={GROUP}>
          <Row to="/readers" icon="user">
            {t('menu.readers')}
          </Row>
          {user && !isDemo(user) && (
            <Row to="/invite-friend" icon="link">
              {t('invitations.friendTitle')}
            </Row>
          )}
          {canBeNotified && (
            <Row
              to="/notifications"
              icon="bell"
              trailing={unread ? <CountPill count={unread} /> : undefined}
            >
              {t('notifications.title')}
            </Row>
          )}
          <Row to="/books/new" icon="pen">
            {t('more.addByHand')}
          </Row>
          <Row to="/scan?mode=many" icon="stack">
            {t('menu.addMany')}
          </Row>
          <Row
            to="/pending"
            icon="clock"
            trailing={counts.pending ? <CountPill count={counts.pending} /> : undefined}
          >
            {t('pendingBooks.title')}
          </Row>
          <InstallRow className={ROW} />
        </nav>

        <section className={GROUP}>
          <div className={ROW}>
            <Icon name="globe" />
            <span className="flex-1">{t('language.label')}</span>
            <LanguagePicker />
          </div>
          <Row to="/account" icon="key">
            {t('more.account')}
          </Row>
          {user && isAdmin(user) && (
            <Row
              to="/admin"
              icon="shield"
              trailing={pendingReports ? <CountPill count={pendingReports} /> : undefined}
            >
              {t('more.admin')}
            </Row>
          )}
          {user && canCurate(user) && (
            <Row
              to="/review"
              icon="review"
              trailing={pendingSuggestions ? <CountPill count={pendingSuggestions} /> : undefined}
            >
              {t('more.review')}
            </Row>
          )}
          <Row to="/about" icon="info">
            {t('more.about')}
          </Row>
          <Row to="/legal" icon="shield">
            {t('more.legal')}
          </Row>
          {isWarned && unsentCount > 0 && (
            <p role="alert" className="px-4 py-3 text-sm leading-snug">
              {t('sync.signOutWarning', { count: unsentCount })}
            </p>
          )}
          <button
            type="button"
            disabled={!isOnline}
            className={`${ROW} cursor-pointer text-wanted hover:bg-ink/5 disabled:cursor-default disabled:opacity-60`}
            onClick={async () => {
              if (unsentCount > 0 && !isWarned) {
                setIsWarned(true);

                return;
              }
              setIsSigningOut(true);

              if (!(await signOut(user?.id ?? ''))) {
                setIsSigningOut(false);
              }
            }}
          >
            <Icon name="logout" />
            {t(isWarned && unsentCount > 0 ? 'sync.signOutAnyway' : 'auth.signOut')}
          </button>
        </section>
      </div>
    </PageLayout>
  );
}

interface RowProps {
  to: string;
  icon: IconName;
  trailing?: ReactNode;
  children: string;
}

function Row({ to, icon, trailing, children }: RowProps) {
  return (
    <Link to={to} className={`${ROW} hover:bg-ink/5`}>
      <Icon name={icon} />
      <span className="flex-1">{children}</span>
      {trailing ?? <Icon name="chevron" className="size-[18px] text-muted" />}
    </Link>
  );
}
