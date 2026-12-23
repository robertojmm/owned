import { useTranslation } from 'react-i18next';
import { Navigate, useSearchParams } from 'react-router';

import { useSession } from '../auth/auth-client';
import { SMALL_OTHER_BUTTON } from '../components/button-styles';
import { Notice } from '../components/notice';
import { PageLayout } from '../components/page-layout';
import { Segmented } from '../components/segmented';
import { useFollowedActivity } from './api';
import { ActivityCard } from './components/activity-card';
import { DiscoverPanel } from './components/discover-panel';

const TABS = ['news', 'discover'] as const;

export default function ReadersPage() {
  const { t } = useTranslation();
  const session = useSession();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'discover' ? 'discover' : 'news';

  if (!session.isPending && !session.data) {
    return <Navigate to="/sign-in" replace />;
  }

  return (
    <PageLayout hasDesktopBar>
      <title>{`${t('social.page')} · Owned?`}</title>
      <h1 className="font-display font-semibold text-[34px] leading-tight lg:text-[40px]">
        {t('social.page')}
      </h1>
      <p className="mt-1 text-muted text-sm leading-relaxed">{t(`social.hints.${tab}`)}</p>
      <div className="mt-5">
        <Segmented
          label={t('social.page')}
          isStretched
          value={tab}
          options={TABS.map(value => ({ value, label: t(`social.tabs.${value}`) }))}
          onChange={value => setParams(value === 'news' ? {} : { tab: value }, { replace: true })}
        />
      </div>
      {session.data &&
        (tab === 'news' ? (
          <Feed />
        ) : (
          <div className="mt-5">
            <DiscoverPanel userId={session.data.user.id} />
          </div>
        ))}
    </PageLayout>
  );
}

function Feed() {
  const { t } = useTranslation();
  const feed = useFollowedActivity();
  const items = feed.data?.pages.flatMap(({ items }) => items) ?? [];
  const now = new Date();

  return (
    <div className="mt-5 flex flex-col gap-3">
      {feed.isPending && (
        <p role="status" className="text-muted">
          {t('social.loading')}
        </p>
      )}
      {feed.isError && (
        <Notice
          title={t('social.problem.title')}
          hint={t('social.problem.hint')}
          onRetry={() => feed.refetch()}
        />
      )}
      {feed.isSuccess && items.length === 0 && (
        <div className="rounded-[20px] border border-line border-dashed bg-surface p-5">
          <p className="font-semibold">{t('social.empty.title')}</p>
          <p className="mt-1 text-muted text-sm leading-relaxed">{t('social.empty.hint')}</p>
        </div>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {items.map(activity => (
            <ActivityCard
              key={`${activity.reader.username}-${activity.book.id}`}
              activity={activity}
              now={now}
            />
          ))}
        </ul>
      )}
      {feed.hasNextPage && (
        <button
          type="button"
          onClick={() => feed.fetchNextPage()}
          disabled={feed.isFetchingNextPage}
          className={`${SMALL_OTHER_BUTTON} self-center px-6`}
        >
          {t('social.more')}
        </button>
      )}
    </div>
  );
}
