import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { TextField } from '../../components/text-field';
import {
  adminProblemOf,
  type ReportedReview,
  useDismissReports,
  useReportedReviews,
  useTakeDownReview,
} from '../api';
import { timeAgo } from '../time-ago';
import { ALERT, BADGE, CARD, DANGER_BUTTON } from './admin-styles';
import { Pager } from './pager';

export function ReportsPanel() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const reports = useReportedReviews(page);

  if (reports.isError) {
    return <p className="text-muted">{t('admin.loadFailed')}</p>;
  }
  if (!reports.data) {
    return <p className="text-muted">{t('admin.loading')}</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      {reports.data.total === 0 ? (
        <p className="text-muted">{t('admin.reports.none')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.data.items.map(review => (
            <ReportedCard key={review.reviewId} review={review} />
          ))}
        </ul>
      )}
      <Pager {...reports.data} onChange={setPage} />
    </div>
  );
}

function ReportedCard({ review }: { review: ReportedReview }) {
  const { t, i18n } = useTranslation();
  const [isTakingDown, setIsTakingDown] = useState(false);
  const takeDown = useTakeDownReview();
  const dismiss = useDismissReports();
  const failure = takeDown.error ?? dismiss.error;

  const onTakeDown = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    takeDown.mutate({ userId: review.userId, bookId: review.bookId, reason });
  };

  return (
    <li className={`${CARD} border-wanted/40`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Link
          to={`/books/by-id/${review.bookId}`}
          className="font-semibold text-[16px] hover:underline"
        >
          {review.bookTitle}
        </Link>
        <span className={`${BADGE} border-wanted/40 text-wanted`}>
          {t('admin.reports.count', { count: review.reports.length })}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
        <span>{t('admin.reviews.by', { name: review.username })}</span>
        {review.hasSpoilers && (
          <span className={`${BADGE} border-line text-muted`}>{t('admin.reviews.spoilers')}</span>
        )}
      </div>
      <p className="whitespace-pre-line text-[15px] leading-relaxed">{review.text}</p>
      <ul className="flex flex-col gap-2 rounded-[14px] bg-raised p-3">
        {review.reports.map(report => (
          <li key={`${report.reporterName}-${report.reportedAt}`} className="flex flex-col gap-0.5">
            <span className="text-sm">
              <span className="font-semibold">
                {t(`reviews.report.reasons.${reasonOf(report.reason)}`)}
              </span>
              {` · ${report.reporterName} · ${timeAgo(report.reportedAt, new Date(), i18n.resolvedLanguage)}`}
            </span>
            {report.detail && <span className="text-[13px] text-muted">{report.detail}</span>}
          </li>
        ))}
      </ul>
      {!isTakingDown ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`${SMALL_OTHER_BUTTON} border-wanted/50 text-wanted`}
            onClick={() => setIsTakingDown(true)}
          >
            {t('admin.reviews.takeDown')}
          </button>
          <button
            type="button"
            className={SMALL_OTHER_BUTTON}
            disabled={dismiss.isPending}
            onClick={() => dismiss.mutate(review.reviewId)}
          >
            {t('admin.reports.dismiss')}
          </button>
        </div>
      ) : (
        <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={onTakeDown}>
          <p className="text-muted text-sm leading-relaxed">{t('admin.reviews.takeDownWhat')}</p>
          <TextField label={t('admin.reason')} name="reason" maxLength={500} required={false} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={DANGER_BUTTON} disabled={takeDown.isPending}>
              {t('admin.reviews.takeDownConfirm')}
            </button>
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              onClick={() => setIsTakingDown(false)}
            >
              {t('admin.cancel')}
            </button>
          </div>
        </form>
      )}
      {failure && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(failure)}`)}
        </p>
      )}
    </li>
  );
}

const REASONS = ['spoilers', 'offensive', 'spam', 'other'] as const;

function reasonOf(reason: string): (typeof REASONS)[number] {
  return REASONS.find(known => known === reason) ?? 'other';
}
