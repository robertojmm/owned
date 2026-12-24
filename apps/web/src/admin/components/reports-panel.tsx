import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import type { ReviewRule } from '../../legal/legal';
import { adminProblemOf, type ReportedReview, useDismissReports, useReportedReviews } from '../api';
import { timeAgo } from '../time-ago';
import { ALERT, BADGE, CARD } from './admin-styles';
import { Pager } from './pager';
import { TakeDownForm } from './take-down-form';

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
  const dismiss = useDismissReports();
  const failure = dismiss.error;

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
        <TakeDownForm
          userId={review.userId}
          bookId={review.bookId}
          suggestedRule={suggestedRuleOf(review)}
          onCancel={() => setIsTakingDown(false)}
        />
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

function suggestedRuleOf(review: ReportedReview): ReviewRule | undefined {
  const counts = new Map<ReviewRule, number>();

  for (const { reason } of review.reports) {
    const rule = RULE_OF_REASON[reasonOf(reason)];
    if (rule) {
      counts.set(rule, (counts.get(rule) ?? 0) + 1);
    }
  }

  return [...counts].sort(([, a], [, b]) => b - a)[0]?.[0];
}

const RULE_OF_REASON: Record<(typeof REASONS)[number], ReviewRule | undefined> = {
  spoilers: 'spoilers',
  offensive: 'offensive',
  spam: 'spam',
  other: undefined,
};
