import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { Avatar } from '../../profile/components/avatar';
import { useFollows } from '../api';
import type { FollowList } from '../types';

export function FollowsPanel() {
  const { t } = useTranslation();
  const follows = useFollows();

  if (!follows.data) {
    return null;
  }

  const { following, followers } = follows.data;

  return (
    <section className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-4">
      <h2 className="font-display font-medium text-[22px]">{t('social.mine.title')}</h2>
      <Readers
        title={t('social.mine.following')}
        list={following}
        empty={t('social.mine.followingNone')}
      />
      <Readers
        title={t('social.mine.followers')}
        list={followers}
        empty={t('social.mine.followersNone')}
      />
    </section>
  );
}

function Readers({ title, list, empty }: { title: string; list: FollowList; empty: string }) {
  const { t } = useTranslation();
  const { shown, hiddenCount } = list;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold text-sm">{title}</h3>
      {shown.length === 0 && hiddenCount === 0 ? (
        <p className="text-muted text-sm">{empty}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {shown.map(({ username, name, avatar }) => (
            <li key={username}>
              <Link
                to={`/u/${username}`}
                className="flex items-center gap-2 rounded-full border border-line py-1 pr-3.5 pl-1 text-sm hover:bg-raised"
              >
                <Avatar avatar={avatar} name={name} className="size-7 text-xs" />
                {name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {hiddenCount > 0 && (
        <p className="text-[13px] text-muted">{t('social.mine.hidden', { count: hiddenCount })}</p>
      )}
    </div>
  );
}
