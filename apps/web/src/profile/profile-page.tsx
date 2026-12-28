import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';

import { isDemo, nameOf, useSession } from '../auth/auth-client';
import { withNextPath } from '../auth/next-path';
import { useShelf } from '../collection/api';
import { BackButton } from '../components/back-button';
import { Bars } from '../components/bars';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { useReadings } from '../reading/api';
import { RatingSummary } from '../reading/components/rating-summary';
import { toDay } from '../reading/days';
import { FollowsPanel } from '../social/components/follows-panel';
import { AvatarPicker } from './components/avatar-picker';
import { PublicProfilePanel } from './components/public-profile-panel';
import { YearLink } from './components/year-link';
import { getProfileStats, type ProfileStats } from './get-profile-stats';

const PANEL = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';
const TITLE = 'font-display font-medium text-[22px]';

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const session = useSession();

  if (!session.isPending && !session.data) {
    return <Navigate to={withNextPath('/sign-in', '/profile')} replace />;
  }

  const user = session.data?.user;
  const username = nameOf(user);

  return (
    <PageLayout>
      <title>{`${t('profile.title')} · Owned?`}</title>
      <header className="flex h-11 items-center">
        <BackButton fallback="/more" />
      </header>
      {user && (
        <div className="mt-3 flex flex-col gap-[18px]">
          <div className="flex flex-wrap items-end gap-x-5 gap-y-4">
            <AvatarPicker userId={user.id} name={username} />
            <div className="flex min-w-0 flex-col gap-1 pb-1">
              <h1 className="break-words font-display font-semibold text-[32px] leading-[1.05] lg:text-[40px]">
                {username}
              </h1>
              {user.createdAt && (
                <p className="text-[15px] text-muted">
                  {t('profile.memberSince', {
                    date: new Date(user.createdAt).toLocaleDateString(i18n.resolvedLanguage, {
                      month: 'long',
                      year: 'numeric',
                    }),
                  })}
                </p>
              )}
            </div>
          </div>
          {user.username && !isDemo(user) && (
            <PublicProfilePanel userId={user.id} username={user.username} name={username} />
          )}
          {!isDemo(user) && <FollowsPanel />}
          {user.username && <YearLink username={user.username} isOwn />}
          <Stats userId={user.id} />
        </div>
      )}
    </PageLayout>
  );
}

function Stats({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const owned = useShelf(userId, 'owned');
  const wanted = useShelf(userId, 'wanted');
  const readings = useReadings(userId);
  const today = toDay(new Date());
  const stats = useMemo(
    () => owned.data && readings.data && getProfileStats(owned.data, readings.data, today),
    [owned.data, readings.data, today],
  );

  if (!owned.data || !wanted.data || !stats) {
    const sources = [owned, wanted, readings];
    const hasFailed = sources.some(
      ({ data, isError, isFetching }) => !data && isError && !isFetching,
    );

    return hasFailed ? (
      <Notice
        title={t('profile.failed')}
        hint={t('books.problems.unexpected.hint')}
        onRetry={() => {
          for (const { refetch } of sources) {
            refetch();
          }
        }}
      />
    ) : (
      <p role="status" className="text-muted">
        {t('profile.loading')}
      </p>
    );
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Figure to="/owned" count={owned.data.length} label={t('profile.owned')} />
        <Figure to="/owned?show=read" count={stats.readCount} label={t('profile.read')} />
        <Figure to="/owned?show=toRead" count={stats.toReadCount} label={t('profile.toRead')} />
        <Figure to="/wanted" count={wanted.data.length} label={t('profile.wanted')} />
      </ul>
      <Readings stats={stats} />
      {stats.averageRating !== undefined && (
        <section className={PANEL}>
          <h2 className={TITLE}>{t('profile.ratings')}</h2>
          <RatingSummary average={stats.averageRating} ratings={stats.ratings} />
        </section>
      )}
      <Formats formats={stats.formats} />
      {stats.authors.length > 0 && (
        <section className={PANEL}>
          <h2 className={TITLE}>{t('profile.authors')}</h2>
          <ol className="flex flex-col">
            {stats.authors.map(({ name, count }) => (
              <li key={name}>
                <Link
                  to={`/owned?${new URLSearchParams({ q: name })}`}
                  className="flex min-h-11 items-center justify-between gap-3 hover:text-accent"
                >
                  <span className="min-w-0 truncate">{name}</span>
                  <span className="shrink-0 text-muted text-sm">{t('shelf.count', { count })}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className="text-[13px] text-muted">{t('profile.privacy')}</p>
    </>
  );
}

function Formats({ formats }: { formats: ProfileStats['formats'] }) {
  const { t } = useTranslation();
  const { paperOnly, both, ebookOnly } = formats;

  if (both + ebookOnly === 0) {
    return null;
  }

  const parts = [
    { key: 'paperOnly', count: paperOnly, bar: 'bg-owned', ink: 'text-owned', show: 'paper' },
    {
      key: 'both',
      count: both,
      bar: 'bg-linear-to-r from-owned to-ebook',
      ink: 'text-ink',
      show: 'paper',
    },
    { key: 'ebookOnly', count: ebookOnly, bar: 'bg-ebook', ink: 'text-ebook', show: 'ebook' },
  ] as const;

  return (
    <section className={PANEL}>
      <h2 className={TITLE}>{t('profile.formats.title')}</h2>
      <div
        role="img"
        aria-label={parts
          .map(({ key, count }) => `${t(`profile.formats.${key}`)}: ${count}`)
          .join(', ')}
        className="flex h-3.5 gap-0.5 overflow-hidden rounded-full"
      >
        {parts
          .filter(({ count }) => count > 0)
          .map(({ key, count, bar }) => (
            <span key={key} className={bar} style={{ flexGrow: count }} />
          ))}
      </div>
      <ul className="grid grid-cols-3 gap-2">
        {parts.map(({ key, count, ink, show }) => (
          <li key={key}>
            <Link
              to={`/owned?show=${show}`}
              className="flex flex-col gap-0.5 rounded-[14px] bg-raised px-2.5 py-3 hover:bg-ink/10"
            >
              <span className={`font-display font-semibold text-[26px] leading-none ${ink}`}>
                {count}
              </span>
              <span className="text-muted text-xs">{t(`profile.formats.${key}`)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted">
        {t('profile.formats.summary', { paper: paperOnly + both, ebook: ebookOnly + both })}
      </p>
    </section>
  );
}

function Figure({ to, count, label }: { to: string; count: number; label: string }) {
  const { i18n } = useTranslation();

  return (
    <li>
      <Link
        to={to}
        className="flex h-full flex-col gap-1 rounded-[20px] border border-line bg-surface p-4 hover:bg-raised"
      >
        <span className="font-display font-semibold text-[34px] leading-none tabular-nums">
          {count.toLocaleString(i18n.resolvedLanguage)}
        </span>
        <span className="text-[13px] text-muted">{label}</span>
      </Link>
    </li>
  );
}

function Readings({ stats }: { stats: ProfileStats }) {
  const { t } = useTranslation();
  const { finishedThisYear, readingCount, undatedCount, years } = stats;
  const details = [
    readingCount > 0 && t('profile.readingNow', { count: readingCount }),
    undatedCount > 0 && t('profile.undated', { count: undatedCount }),
  ].filter(Boolean);

  return (
    <section className={PANEL}>
      <h2 className={TITLE}>{t('profile.readings')}</h2>
      <p>
        {finishedThisYear > 0
          ? t('profile.thisYear', { count: finishedThisYear })
          : t('profile.noneThisYear')}
      </p>
      {years.length > 0 && (
        <Bars
          hasCounts
          bars={years.map(({ year, count }) => ({ label: year, name: year, count }))}
        />
      )}
      {details.length > 0 && <p className="text-[13px] text-muted">{details.join(' · ')}</p>}
    </section>
  );
}
