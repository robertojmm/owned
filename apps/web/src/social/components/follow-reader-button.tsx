import { useTranslation } from 'react-i18next';

import { isDemo, useSession } from '../../auth/auth-client';
import { useFollow, useFollows } from '../api';

export function FollowReaderButton({ username }: { username: string }) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const user = session?.user;
  const canFollow = Boolean(user && !isDemo(user) && user.username !== username);
  const follows = useFollows(canFollow);
  const follow = useFollow(username);

  if (!canFollow || !follows.data) {
    return null;
  }

  const isFollowing = follows.data.following.shown.some(reader => reader.username === username);

  return (
    <button
      type="button"
      aria-pressed={isFollowing}
      aria-label={t(isFollowing ? 'social.unfollowReader' : 'social.followReader', { username })}
      disabled={follow.isPending}
      onClick={() => follow.mutate(!isFollowing)}
      className={`min-h-8 shrink-0 cursor-pointer rounded-full border px-3 font-semibold text-[13px] disabled:opacity-60 ${
        isFollowing
          ? 'border-line text-muted hover:text-ink'
          : 'border-accent/60 text-accent hover:bg-accent/10'
      }`}
    >
      {t(isFollowing ? 'social.unfollow' : 'social.follow')}
    </button>
  );
}
