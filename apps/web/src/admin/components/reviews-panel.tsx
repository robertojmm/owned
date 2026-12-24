import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { type AdminReview, useReviews } from '../api';
import { BADGE, CARD } from './admin-styles';
import { Pager } from './pager';
import { TakeDownForm } from './take-down-form';

export function ReviewsPanel() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const reviews = useReviews(page);

  if (reviews.isError) {
    return <p className="text-muted">{t('admin.loadFailed')}</p>;
  }
  if (!reviews.data) {
    return <p className="text-muted">{t('admin.loading')}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {reviews.data.total === 0 ? (
        <p className="text-muted">{t('admin.reviews.none')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.data.items.map(review => (
            <ReviewCard key={`${review.userId}/${review.bookId}`} review={review} />
          ))}
        </ul>
      )}
      <Pager {...reviews.data} onChange={setPage} />
    </div>
  );
}

function ReviewCard({ review }: { review: AdminReview }) {
  const { t, i18n } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <li className={CARD}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Link
          to={`/books/by-id/${review.bookId}`}
          className="font-semibold text-[16px] hover:underline"
        >
          {review.bookTitle}
        </Link>
        <span className="text-muted text-xs">
          {new Date(review.writtenAt).toLocaleDateString(i18n.resolvedLanguage, {
            dateStyle: 'medium',
          })}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-muted text-[13px]">
        <span>{t('admin.reviews.by', { name: review.username })}</span>
        {review.hasSpoilers && (
          <span className={`${BADGE} border-line text-muted`}>{t('admin.reviews.spoilers')}</span>
        )}
        {review.isBanned && (
          <span className={`${BADGE} border-wanted/40 text-wanted`}>
            {t('admin.readers.isBanned')}
          </span>
        )}
      </div>
      <p className="whitespace-pre-line text-[15px] leading-relaxed">{review.text}</p>
      {!isConfirming ? (
        <button
          type="button"
          className={`self-start ${SMALL_OTHER_BUTTON} border-wanted/50 text-wanted`}
          onClick={() => setIsConfirming(true)}
        >
          {t('admin.reviews.takeDown')}
        </button>
      ) : (
        <TakeDownForm
          userId={review.userId}
          bookId={review.bookId}
          onCancel={() => setIsConfirming(false)}
        />
      )}
    </li>
  );
}
