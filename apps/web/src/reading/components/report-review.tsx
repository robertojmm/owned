import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { REPORT_REASONS, type ReportReason, useReportReview } from '../api';

export function ReportReview({ reviewId }: { reviewId: string }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('spoilers');
  const [detail, setDetail] = useState('');
  const report = useReportReview(reviewId);

  if (report.isSuccess) {
    return (
      <p role="status" className="text-[13px] text-muted">
        {t('reviews.report.sent')}
      </p>
    );
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        className="min-h-8 cursor-pointer text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline"
        onClick={() => setIsOpen(true)}
      >
        {t('reviews.report.open')}
      </button>
    );
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    report.mutate({ reason, detail: detail.trim() || undefined });
  };

  return (
    <form
      onSubmit={submit}
      className="flex basis-full flex-col gap-2.5 rounded-[14px] bg-raised p-3.5"
    >
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1.5 font-semibold text-sm">{t('reviews.report.why')}</legend>
        {REPORT_REASONS.map(value => (
          <label key={value} className="flex min-h-10 items-center gap-2.5 text-sm">
            <input
              type="radio"
              name="reason"
              value={value}
              checked={reason === value}
              onChange={() => setReason(value)}
              className="size-5 accent-accent"
            />
            {t(`reviews.report.reasons.${value}`)}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold text-sm">{t('reviews.report.detail')}</span>
        <textarea
          name="detail"
          value={detail}
          rows={2}
          maxLength={500}
          onChange={event => setDetail(event.target.value)}
          className="w-full resize-y rounded-[14px] border border-line bg-transparent p-3 text-base text-ink leading-relaxed outline-none focus:border-accent"
        />
      </label>
      <p className="text-[13px] text-muted">{t('reviews.report.privacy')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={report.isPending} className={SMALL_MAIN_BUTTON}>
          {t('reviews.report.send')}
        </button>
        <button
          type="button"
          className={SMALL_OTHER_BUTTON}
          onClick={() => {
            report.reset();
            setIsOpen(false);
          }}
        >
          {t('common.cancel')}
        </button>
      </div>
      {report.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('reviews.report.failed')}
        </p>
      )}
    </form>
  );
}
