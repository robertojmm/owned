import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useFollowedActivity, useRecentActivity } from '../api';
import { ActivityCard } from './activity-card';

const SHOWN_ON_HOME = 3;

export function HomeActivity() {
  const { t } = useTranslation();
  const followed = useFollowedActivity();
  const recent = useRecentActivity();
  const now = new Date();
  const latest = (followed.data?.pages[0]?.items ?? []).slice(0, SHOWN_ON_HOME);
  const others = recent.data ?? [];

  return (
    <>
      {latest.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display font-medium text-[22px]">{t('social.home.followed')}</h2>
            <Link to="/readers" className="text-accent text-sm hover:underline">
              {t('social.home.seeAll')}
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {latest.map(activity => (
              <ActivityCard
                key={`${activity.reader.username}-${activity.book.id}`}
                activity={activity}
                now={now}
              />
            ))}
          </ul>
        </section>
      )}
      {others.length > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="font-display font-medium text-[22px]">{t('social.home.movement')}</h2>
            <p className="text-[13px] text-muted">{t('social.home.movementHint')}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {others.map(activity => (
              <ActivityCard
                key={`${activity.reader.username}-${activity.book.id}`}
                activity={activity}
                now={now}
              />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
