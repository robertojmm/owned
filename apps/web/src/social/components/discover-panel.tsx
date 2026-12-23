import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { isDemo, useSession } from '../../auth/auth-client';
import { BookCover } from '../../books/components/book-cover';
import { useChangeCollection } from '../../collection/api';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Notice } from '../../components/notice';
import { Avatar } from '../../profile/components/avatar';
import { useDiscovery, useFollow } from '../api';
import type { Recommendation, SimilarReader } from '../types';

export function DiscoverPanel({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const discovery = useDiscovery();

  if (discovery.isPending) {
    return (
      <p role="status" className="text-muted">
        {t('social.loading')}
      </p>
    );
  }
  if (discovery.isError) {
    return (
      <Notice
        title={t('social.problem.title')}
        hint={t('social.problem.hint')}
        onRetry={() => discovery.refetch()}
      />
    );
  }

  const { similar, recommendations } = discovery.data;

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display font-medium text-[22px]">{t('social.discover.similar')}</h2>
          <p className="text-[13px] text-muted">{t('social.discover.similarHint')}</p>
        </div>
        {similar.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {similar.map(similarReader => (
              <SimilarRow key={similarReader.reader.username} similar={similarReader} />
            ))}
          </ul>
        ) : (
          <Empty text={t('social.discover.similarNone')} />
        )}
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display font-medium text-[22px]">
            {t('social.discover.recommended')}
          </h2>
          <p className="text-[13px] text-muted">{t('social.discover.recommendedHint')}</p>
        </div>
        {recommendations.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {recommendations.map(recommendation => (
              <RecommendationRow
                key={recommendation.book.id}
                userId={userId}
                recommendation={recommendation}
              />
            ))}
          </ul>
        ) : (
          <Empty text={t('social.discover.recommendedNone')} />
        )}
      </section>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded-[20px] border border-line border-dashed bg-surface p-4 text-muted text-sm leading-relaxed">
      {text}
    </p>
  );
}

function SimilarRow({ similar }: { similar: SimilarReader }) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const { reader, percent, commonCount } = similar;
  const follow = useFollow(reader.username);
  const [isFollowing, setIsFollowing] = useState(false);
  const canFollow = session?.user && !isDemo(session.user);

  return (
    <li className="flex items-center gap-3 rounded-[20px] border border-line bg-surface p-4">
      <Link to={`/u/${reader.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <Avatar avatar={reader.avatar} name={reader.name} className="size-11 text-base" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold hover:text-accent">{reader.name}</span>
          <span className="text-[13px] text-muted">
            {t('social.discover.affinity', { percent, count: commonCount })}
          </span>
        </span>
      </Link>
      {canFollow && (
        <button
          type="button"
          aria-pressed={isFollowing}
          disabled={follow.isPending}
          onClick={() =>
            follow.mutate(!isFollowing, { onSuccess: () => setIsFollowing(!isFollowing) })
          }
          className={`${isFollowing ? SMALL_OTHER_BUTTON : SMALL_MAIN_BUTTON} shrink-0 px-4`}
        >
          {t(isFollowing ? 'social.unfollow' : 'social.follow')}
        </button>
      )}
    </li>
  );
}

function RecommendationRow({
  userId,
  recommendation,
}: {
  userId: string;
  recommendation: Recommendation;
}) {
  const { t, i18n } = useTranslation();
  const change = useChangeCollection(userId);
  const { book, raters, raterCount, average } = recommendation;
  const path = `/books/by-id/${book.id}`;
  const names = raters.map(({ name }) => name).join(', ');
  const others = raterCount - raters.length;

  return (
    <li className="flex gap-3.5 rounded-[20px] border border-line bg-surface p-4">
      <Link to={path} aria-label={book.title} className="shrink-0">
        <BookCover
          url={book.coverUrl}
          title={book.title}
          author={book.authors[0]}
          isSmall
          className="w-[56px]"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          to={path}
          className="font-display font-semibold text-[18px] leading-tight hover:text-accent"
        >
          {book.title}
        </Link>
        {book.authors.length > 0 && (
          <span className="text-muted text-sm">{book.authors.join(', ')}</span>
        )}
        <span className="text-[13px] text-muted">
          {t('social.discover.ratedBy', {
            names,
            count: others,
            average: average.toLocaleString(i18n.resolvedLanguage),
          })}
        </span>
        {change.isSuccess ? (
          <p role="status" className="mt-1 text-sm text-wanted">
            {t('social.discover.wanted')}
          </p>
        ) : (
          <button
            type="button"
            disabled={change.isPending}
            onClick={() =>
              change.mutate({
                type: 'want',
                bookId: book.id,
                label: { title: book.title, ...(book.coverUrl && { coverUrl: book.coverUrl }) },
              })
            }
            className={`mt-1 self-start ${SMALL_OTHER_BUTTON} px-4`}
          >
            {t('social.discover.want')}
          </button>
        )}
      </div>
    </li>
  );
}
