import { useTranslation } from 'react-i18next';

import { isDemo, useSession } from '../../auth/auth-client';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { useFollow, useFollowStatus } from '../api';

export function FollowPanel({ username }: { username: string }) {
  const { t, i18n } = useTranslation();
  const { data: session } = useSession();
  const status = useFollowStatus(username);
  const follow = useFollow(username);

  if (!status.data) {
    return null;
  }

  const { followerCount, followingCount, isFollowing, isOwn } = status.data;
  const canFollow = !isOwn && session?.user && !isDemo(session.user);
  const number = (count: number) => count.toLocaleString(i18n.resolvedLanguage);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[15px] text-muted">
        <span className="font-semibold text-ink tabular-nums">{number(followerCount)}</span>{' '}
        {t('social.followers', { count: followerCount })} ·{' '}
        <span className="font-semibold text-ink tabular-nums">{number(followingCount)}</span>{' '}
        {t('social.following')}
      </p>
      {canFollow && (
        <button
          type="button"
          aria-pressed={isFollowing}
          disabled={follow.isPending}
          onClick={() => follow.mutate(!isFollowing)}
          className={`${isFollowing ? SMALL_OTHER_BUTTON : SMALL_MAIN_BUTTON} min-w-32 px-5`}
        >
          {t(isFollowing ? 'social.unfollow' : 'social.follow')}
        </button>
      )}
      {follow.isError && (
        <p role="alert" className="w-full text-sm text-red-400">
          {t('social.followFailed')}
        </p>
      )}
    </div>
  );
}
