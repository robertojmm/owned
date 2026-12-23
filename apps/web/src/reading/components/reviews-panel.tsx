import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAX_REVIEW_LENGTH } from '@owned/reading-domain';

import { isDemo, useSession } from '../../auth/auth-client';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { Stars } from '../../components/stars';
import { Avatar } from '../../profile/components/avatar';
import { profilePath } from '../../profile/profile-path';
import { useBookReviews, useChangeReview, useMarkHelpful, useReadings } from '../api';
import type { BookReview, Review } from '../types';
import { ReportReview } from './report-review';
import { ReviewText } from './review-text';

export function ReviewsPanel({ userId, bookId }: { userId: string; bookId: string }) {
  const { t } = useTranslation();
  const { data } = useBookReviews(userId, bookId);
  const readings = useReadings(userId);
  const session = useSession();
  const canReview = !isDemo(session.data?.user);
  const hasRead = Boolean(
    readings.data
      ?.find(book => book.bookId === bookId)
      ?.readings.some(({ isFinished }) => isFinished),
  );

  const canWrite = hasRead && canReview;

  if (!data || (!canWrite && data.reviews.length === 0)) {
    return null;
  }

  return (
    <section
      aria-label={t('reviews.title')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <h2 className="font-display font-medium text-[22px]">{t('reviews.title')}</h2>
      {canWrite && (
        <OwnReview
          userId={userId}
          bookId={bookId}
          review={data.own}
          helpfulCount={data.ownHelpfulCount}
        />
      )}
      {data.reviews.length > 0 ? (
        <ul className="flex flex-col">
          {data.reviews.map(review => (
            <ReviewRow
              key={review.id}
              userId={userId}
              bookId={bookId}
              review={review}
              canReport={canReview}
            />
          ))}
        </ul>
      ) : (
        <p className="text-muted text-sm">{t('reviews.none')}</p>
      )}
    </section>
  );
}

function OwnReview({
  userId,
  bookId,
  review,
  helpfulCount,
}: {
  userId: string;
  bookId: string;
  review?: Review;
  helpfulCount: number;
}) {
  const { t } = useTranslation();
  const change = useChangeReview(userId, bookId);
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <ReviewForm
        review={review}
        isSaving={change.isPending}
        hasFailed={change.isError}
        onCancel={() => {
          change.reset();
          setIsEditing(false);
        }}
        onSave={changed => change.mutate(changed, { onSuccess: () => setIsEditing(false) })}
      />
    );
  }

  if (!review) {
    return (
      <button
        type="button"
        className={`self-start ${SMALL_MAIN_BUTTON}`}
        onClick={() => setIsEditing(true)}
      >
        {t('reviews.write')}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-[14px] bg-raised p-3.5">
      <p className="font-semibold text-sm">{t('reviews.yours')}</p>
      <p className="whitespace-pre-line break-words text-[15px] leading-relaxed">{review.text}</p>
      {review.hasSpoilers && <p className="text-[13px] text-muted">{t('reviews.markedSpoiler')}</p>}
      {helpfulCount > 0 && (
        <p className="text-[13px] text-muted">
          {t('reviews.helpful.own', { count: helpfulCount })}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setIsEditing(true)}>
          {t('reviews.edit')}
        </button>
        <button
          type="button"
          disabled={change.isPending}
          className={SMALL_OTHER_BUTTON}
          onClick={() => change.mutate(undefined)}
        >
          {t('reviews.remove')}
        </button>
      </div>
      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('reviews.failed')}
        </p>
      )}
    </div>
  );
}

interface ReviewFormProps {
  review?: Review;
  isSaving: boolean;
  hasFailed: boolean;
  onSave: (review: Review) => void;
  onCancel: () => void;
}

function ReviewForm({ review, isSaving, hasFailed, onSave, onCancel }: ReviewFormProps) {
  const { t } = useTranslation();
  const [text, setText] = useState(review?.text ?? '');
  const [hasSpoilers, setHasSpoilers] = useState(review?.hasSpoilers ?? false);
  const length = [...text.trim()].length;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ text, hasSpoilers });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2.5">
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold text-sm">{t('reviews.yours')}</span>
        <textarea
          name="review"
          value={text}
          rows={5}
          maxLength={MAX_REVIEW_LENGTH + 200}
          placeholder={t('reviews.placeholder')}
          onChange={event => setText(event.target.value)}
          className="w-full resize-y rounded-[14px] border border-line bg-transparent p-3 text-base text-ink leading-relaxed outline-none placeholder:text-muted focus:border-accent"
        />
      </label>
      <p
        className={`self-end text-[13px] tabular-nums ${length > MAX_REVIEW_LENGTH ? 'text-accent' : 'text-muted'}`}
      >
        {t('reviews.length', { length, max: MAX_REVIEW_LENGTH })}
      </p>
      <label className="flex min-h-11 items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={hasSpoilers}
          onChange={event => setHasSpoilers(event.target.checked)}
          className="size-5 accent-accent"
        />
        {t('reviews.hasSpoilers')}
      </label>
      <p className="text-[13px] text-muted">{t('reviews.privacy')}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isSaving || length === 0 || length > MAX_REVIEW_LENGTH}
          className={SMALL_MAIN_BUTTON}
        >
          {t('reviews.save')}
        </button>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
      {hasFailed && (
        <p role="alert" className="text-accent text-sm">
          {t('reviews.failed')}
        </p>
      )}
    </form>
  );
}

interface ReviewRowProps {
  userId: string;
  bookId: string;
  review: BookReview;
  canReport: boolean;
}

function ReviewRow({ userId, bookId, review, canReport }: ReviewRowProps) {
  const { t, i18n } = useTranslation();
  const { author, rating, writtenAt } = review;
  const name = author?.name ?? t('reviews.anonymous');

  return (
    <li className="flex flex-col gap-2 border-line border-t py-3.5 first:border-t-0 first:pt-0">
      <div className="flex items-center gap-2.5">
        <Avatar avatar={author?.avatar} name="?" className="size-8 text-sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          {author ? (
            <Link
              to={profilePath(author.username)}
              className="truncate font-semibold text-sm hover:text-accent"
            >
              {name}
            </Link>
          ) : (
            <span className="font-semibold text-sm text-muted">{name}</span>
          )}
          <span className="text-[13px] text-muted">
            {new Date(writtenAt).toLocaleDateString(i18n.resolvedLanguage, {
              month: 'long',
              year: 'numeric',
            })}
          </span>
        </div>
        {rating && <Stars rating={rating} />}
      </div>
      <ReviewText review={review} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {canReport ? (
          <HelpfulButton userId={userId} bookId={bookId} review={review} />
        ) : (
          review.helpfulCount > 0 && (
            <span className="text-[13px] text-muted">
              {t('reviews.helpful.count', { count: review.helpfulCount })}
            </span>
          )
        )}
        {canReport && <ReportReview reviewId={review.id} />}
      </div>
    </li>
  );
}

function HelpfulButton({ userId, bookId, review }: Omit<ReviewRowProps, 'canReport'>) {
  const { t } = useTranslation();
  const mark = useMarkHelpful(userId, bookId, review.id);
  const { isHelpful, helpfulCount } = review;

  return (
    <button
      type="button"
      aria-pressed={isHelpful}
      disabled={mark.isPending}
      onClick={() => mark.mutate(!isHelpful)}
      className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] ${
        isHelpful
          ? 'border-accent/60 bg-accent/10 text-accent'
          : 'border-line text-muted hover:text-ink'
      }`}
    >
      <Icon name="check" className="size-3.5" strokeWidth={2.4} />
      {t('reviews.helpful.mark')}
      {helpfulCount > 0 && <span className="tabular-nums">· {helpfulCount}</span>}
    </button>
  );
}
