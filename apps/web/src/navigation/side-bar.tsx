import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';

import { usePendingReports } from '../admin/api';
import { canCurate, isAdmin, nameOf, useSession } from '../auth/auth-client';
import { CountPill } from '../components/count-pill';
import { Icon, type IconName } from '../components/icon';
import { Logo } from '../components/logo';
import { usePendingSuggestions } from '../curation/api';
import { LANGUAGES } from '../i18n';
import { useCanBeNotified, useUnreadNotifications } from '../notifications/api';
import { ReaderAvatar } from '../profile/components/avatar';
import { type Section, sectionOf } from './sections';
import { useCounts } from './use-counts';

interface SideLinkProps {
  to: string;
  icon: IconName;
  section: Section;
  current: Section | undefined;
  children: string;
  trailing?: React.ReactNode;
}

function SideLink({ to, icon, section, current, children, trailing }: SideLinkProps) {
  const isCurrent = section === current;

  return (
    <Link
      to={to}
      aria-current={isCurrent ? 'page' : undefined}
      className={`flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] ${
        isCurrent ? 'bg-raised font-semibold text-ink' : 'font-medium text-muted hover:text-ink'
      }`}
    >
      <Icon name={icon} />
      <span className="flex-1">{children}</span>
      {trailing}
    </Link>
  );
}

export function SideBar() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { data: session } = useSession();
  const counts = useCounts();
  const current = sectionOf(pathname, search);
  const pendingReports = usePendingReports(Boolean(session && isAdmin(session.user))).data?.count;
  const pendingSuggestions = usePendingSuggestions(Boolean(session && canCurate(session.user))).data
    ?.count;
  const number = (count: number | undefined) =>
    count !== undefined && <span className="text-muted text-sm tabular-nums">{count}</span>;
  const username = nameOf(session?.user);
  const canBeNotified = useCanBeNotified();
  const unread = useUnreadNotifications().data?.count;

  return (
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col gap-6 overflow-y-auto border-line border-r bg-[#15161b] px-4 py-6 lg:flex">
      <Link to="/" className="px-3 text-[26px]">
        <Logo />
      </Link>
      <Link
        to="/scan"
        className="flex h-12 items-center justify-center gap-2.5 rounded-[14px] bg-accent font-semibold text-[15px] text-surface-deep hover:brightness-110"
      >
        <Icon name="scan" strokeWidth={2.2} />
        {t('menu.scan')}
      </Link>
      <nav aria-label={t('menu.sections')} className="flex flex-col gap-1">
        <SideLink to="/" icon="home" section="home" current={current}>
          {t('menu.home')}
        </SideLink>
        <SideLink
          to="/owned"
          icon="books"
          section="owned"
          current={current}
          trailing={number(counts.owned)}
        >
          {t('shelf.owned')}
        </SideLink>
        <SideLink
          to="/wanted"
          icon="heart"
          section="wanted"
          current={current}
          trailing={number(counts.wanted)}
        >
          {t('shelf.wanted')}
        </SideLink>
        <SideLink to="/readers" icon="user" section="readers" current={current}>
          {t('menu.readers')}
        </SideLink>
        {canBeNotified && (
          <SideLink
            to="/notifications"
            icon="bell"
            section="notifications"
            current={current}
            trailing={unread ? <CountPill count={unread} /> : undefined}
          >
            {t('notifications.title')}
          </SideLink>
        )}
        <SideLink to="/scan?mode=many" icon="stack" section="many" current={current}>
          {t('menu.addMany')}
        </SideLink>
        <SideLink to="/books/new" icon="pen" section="manual" current={current}>
          {t('menu.addByHand')}
        </SideLink>
        <SideLink
          to="/pending"
          icon="clock"
          section="pending"
          current={current}
          trailing={counts.pending ? <CountPill count={counts.pending} /> : undefined}
        >
          {t('menu.pending')}
        </SideLink>
        {session && isAdmin(session.user) && (
          <SideLink
            to="/admin"
            icon="shield"
            section="admin"
            current={current}
            trailing={pendingReports ? <CountPill count={pendingReports} /> : undefined}
          >
            {t('menu.admin')}
          </SideLink>
        )}
        {session && canCurate(session.user) && (
          <SideLink
            to="/review"
            icon="review"
            section="review"
            current={current}
            trailing={pendingSuggestions ? <CountPill count={pendingSuggestions} /> : undefined}
          >
            {t('menu.review')}
          </SideLink>
        )}
      </nav>
      <div className="mt-auto flex items-center gap-3 rounded-[14px] border border-line p-3">
        <Link to="/more" className="flex min-w-0 flex-1 items-center gap-3">
          {session && (
            <ReaderAvatar userId={session.user.id} name={username} className="size-9 text-base" />
          )}
          <span className="truncate font-semibold text-sm">{username}</span>
        </Link>
        <CompactLanguages />
      </div>
    </aside>
  );
}

function CompactLanguages() {
  const { t, i18n } = useTranslation();

  return (
    <fieldset aria-label={t('language.label')} className="flex items-center gap-1 text-[13px]">
      {LANGUAGES.map((language, index) => (
        <span key={language} className="flex items-center gap-1">
          {index > 0 && <span className="text-muted">·</span>}
          <button
            type="button"
            lang={language}
            aria-label={t(`language.${language}`)}
            aria-pressed={i18n.resolvedLanguage === language}
            className={`cursor-pointer underline-offset-4 ${
              i18n.resolvedLanguage === language
                ? 'text-ink underline'
                : 'text-muted hover:text-ink'
            }`}
            onClick={() => i18n.changeLanguage(language)}
          >
            {language.toUpperCase()}
          </button>
        </span>
      ))}
    </fieldset>
  );
}
