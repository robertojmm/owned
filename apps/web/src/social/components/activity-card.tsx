import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { timeAgo } from '../../admin/time-ago';
import { BookCover } from '../../books/components/book-cover';
import { Stars } from '../../components/stars';
import { Avatar } from '../../profile/components/avatar';
import { ReviewText } from '../../reading/components/review-text';
import type { Activity } from '../types';

export function ActivityCard({ activity, now }: { activity: Activity; now: Date }) {
  const { t, i18n } = useTranslation();
  const { reader, book, status, percent, rating, review, at } = activity;
  const profilePath = `/u/${reader.username}`;
  const bookPath = `/books/by-id/${book.id}`;

  return (
    <li className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4">
      <div className="flex items-center gap-3">
        <Link to={profilePath} aria-hidden="true" tabIndex={-1}>
          <Avatar avatar={reader.avatar} name={reader.name} className="size-9 text-sm" />
        </Link>
        <p className="min-w-0 flex-1 text-[15px] leading-snug">
          <Link to={profilePath} className="font-semibold hover:text-accent">
            {reader.name}
          </Link>{' '}
          <span className="text-muted">
            {percent === undefined
              ? t(`social.activity.${status}`)
              : t('social.activity.progress', { percent })}
          </span>
        </p>
        <time dateTime={at} className="shrink-0 text-[13px] text-muted">
          {timeAgo(at, now, i18n.resolvedLanguage)}
        </time>
      </div>
      <div className="flex gap-3.5">
        <Link to={bookPath} aria-label={book.title} className="shrink-0">
          <BookCover
            url={book.coverUrl}
            title={book.title}
            author={book.authors[0]}
            isSmall
            className="w-[52px]"
          />
        </Link>
        <div className="flex min-w-0 flex-col gap-1">
          <Link
            to={bookPath}
            className="font-display font-semibold text-[18px] leading-tight hover:text-accent"
          >
            {book.title}
          </Link>
          {book.authors.length > 0 && (
            <span className="text-muted text-sm">{book.authors.join(', ')}</span>
          )}
          {percent !== undefined && (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label={t('reading.progress.label')}
              className="mt-1.5 h-1.5 w-32 overflow-hidden rounded-full bg-raised"
            >
              <div
                className="h-full rounded-full bg-other"
                style={{ width: `${Math.max(percent, percent > 0 ? 3 : 0)}%` }}
              />
            </div>
          )}
          {rating && <Stars rating={rating} />}
          {review && (
            <span className="mt-1 line-clamp-4">
              <ReviewText review={review} />
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
