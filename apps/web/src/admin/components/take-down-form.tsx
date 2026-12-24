import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { TextField } from '../../components/text-field';
import { REVIEW_RULES, type ReviewRule } from '../../legal/legal';
import { adminProblemOf, useTakeDownReview } from '../api';
import { ALERT, DANGER_BUTTON } from './admin-styles';

export function TakeDownForm({
  userId,
  bookId,
  suggestedRule,
  onCancel,
}: {
  userId: string;
  bookId: string;
  suggestedRule?: ReviewRule;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [rule, setRule] = useState<ReviewRule | undefined>(suggestedRule);
  const takeDown = useTakeDownReview();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!rule) {
      return;
    }
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    takeDown.mutate({ userId, bookId, rule, reason });
  };

  return (
    <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={onSubmit}>
      <p className="text-muted text-sm leading-relaxed">{t('admin.reviews.takeDownWhat')}</p>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1.5 font-semibold text-sm">{t('admin.reviews.rule')}</legend>
        {REVIEW_RULES.map(value => (
          <label key={value} className="flex min-h-10 items-center gap-2.5 text-sm">
            <input
              type="radio"
              name="rule"
              value={value}
              required
              checked={rule === value}
              onChange={() => setRule(value)}
              className="size-5 shrink-0 accent-accent"
            />
            {t(`legal.rules.${value}`)}
          </label>
        ))}
      </fieldset>
      <TextField
        label={t('admin.reviews.explanation')}
        hint={t('admin.reviews.explanationHint')}
        name="reason"
        maxLength={500}
        required={false}
      />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={DANGER_BUTTON} disabled={takeDown.isPending || !rule}>
          {t('admin.reviews.takeDownConfirm')}
        </button>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={onCancel}>
          {t('admin.cancel')}
        </button>
      </div>
      {takeDown.isError && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(takeDown.error)}`)}
        </p>
      )}
    </form>
  );
}
