import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_READING_GOAL, MIN_READING_GOAL } from '@owned/reading-domain';

import {
  FIELD_BOX,
  FIELD_INPUT,
  SMALL_MAIN_BUTTON,
  SMALL_OTHER_BUTTON,
} from '../../components/button-styles';
import { useReadingGoal, useSetReadingGoal } from '../api';
import { goalPace } from '../goal-pace';
import type { GoalProgress as Progress } from '../types';

const PANEL = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';

export function GoalCard({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const today = new Date();
  const year = today.getFullYear();
  const isDecember = today.getMonth() === 11;
  const goal = useReadingGoal(userId, year);
  const next = useReadingGoal(userId, year + 1, isDecember);
  const [editing, setEditing] = useState<number>();

  if (!goal.data) {
    return null;
  }

  if (editing !== undefined) {
    const current = editing === year ? goal.data.target : next.data?.target;

    return (
      <GoalForm
        userId={userId}
        year={editing}
        target={current}
        onDone={() => setEditing(undefined)}
      />
    );
  }

  const { target, finishedCount } = goal.data;
  const canPlanNext = isDecember && next.data && next.data.target === undefined;

  return (
    <section aria-label={t('goal.title', { year })} className={PANEL}>
      {target === undefined ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="font-display font-medium text-[20px]">{t('goal.title', { year })}</h2>
            <p className="text-[13px] text-muted">
              {t('goal.invite', { count: finishedCount, year })}
            </p>
          </div>
          <button
            type="button"
            className={`${SMALL_OTHER_BUTTON} px-4`}
            onClick={() => setEditing(year)}
          >
            {t('goal.set')}
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display font-medium text-[20px]">{t('goal.title', { year })}</h2>
            <button
              type="button"
              className="cursor-pointer text-accent text-sm"
              onClick={() => setEditing(year)}
            >
              {t('goal.change')}
            </button>
          </div>
          <GoalBar year={year} goal={{ target, finishedCount }} />
        </>
      )}
      {canPlanNext && (
        <button
          type="button"
          className="cursor-pointer self-start text-accent text-sm underline-offset-4 hover:underline"
          onClick={() => setEditing(year + 1)}
        >
          {t('goal.planNext', { year: year + 1 })}
        </button>
      )}
      {isDecember && next.data?.target !== undefined && (
        <p className="text-[13px] text-muted">
          {t('goal.next', { year: year + 1, count: next.data.target })}{' '}
          <button
            type="button"
            className="cursor-pointer text-accent"
            onClick={() => setEditing(year + 1)}
          >
            {t('goal.change')}
          </button>
        </p>
      )}
    </section>
  );
}

export function GoalBar({ year, goal }: { year: number; goal: Progress }) {
  const { t, i18n } = useTranslation();
  const { target, finishedCount } = goal;
  const percent = Math.min(100, Math.round((finishedCount / target) * 100));
  const number = (value: number) => value.toLocaleString(i18n.resolvedLanguage);

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[15px]">
        <span className="font-display font-semibold text-[28px] tabular-nums">
          {number(finishedCount)}
        </span>{' '}
        <span className="text-muted">
          {t('goal.of', { count: target, target: number(target) })}
        </span>
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={Math.min(finishedCount, target)}
        aria-label={t('goal.title', { year })}
        className="h-2.5 overflow-hidden rounded-full bg-raised"
      >
        <div
          className={`h-full rounded-full ${percent === 100 ? 'bg-owned' : 'bg-accent'}`}
          style={{ width: `${Math.max(percent, finishedCount > 0 ? 3 : 0)}%` }}
        />
      </div>
      <Pace year={year} goal={goal} />
    </div>
  );
}

function Pace({ year, goal }: { year: number; goal: Progress }) {
  const { t } = useTranslation();
  const pace = goalPace(goal.target, goal.finishedCount, year, new Date());

  switch (pace.kind) {
    case 'met':
      return <p className="font-semibold text-owned text-sm">{t('goal.pace.met')}</p>;
    case 'missed':
      return <p className="text-muted text-sm">{t('goal.pace.missed', { count: pace.left })}</p>;
    case 'ahead':
      return <p className="text-muted text-sm">{t('goal.pace.ahead', { count: pace.count })}</p>;
    case 'behind':
      return <p className="text-muted text-sm">{t('goal.pace.behind', { count: pace.count })}</p>;
    case 'onPace':
      return <p className="text-muted text-sm">{t('goal.pace.onPace')}</p>;
    default:
      return <p className="text-muted text-sm">{t('goal.pace.notStarted', { year })}</p>;
  }
}

function GoalForm({
  userId,
  year,
  target,
  onDone,
}: {
  userId: string;
  year: number;
  target?: number;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const change = useSetReadingGoal(userId, year);
  const [value, setValue] = useState(String(target ?? 12));
  const number = Number(value);
  const isValid =
    Number.isInteger(number) && number >= MIN_READING_GOAL && number <= MAX_READING_GOAL;

  const submit = (event: FormEvent) => {
    event.preventDefault();

    if (isValid) {
      change.mutate(number, { onSuccess: onDone });
    }
  };

  return (
    <form onSubmit={submit} aria-label={t('goal.title', { year })} className={PANEL}>
      <label htmlFor="goal-target" className="font-display font-medium text-[20px]">
        {t('goal.question', { year })}
      </label>
      <div className={`${FIELD_BOX} h-13 px-4`}>
        <input
          id="goal-target"
          type="number"
          inputMode="numeric"
          min={MIN_READING_GOAL}
          max={MAX_READING_GOAL}
          value={value}
          onChange={event => setValue(event.target.value)}
          className={FIELD_INPUT}
        />
        <span className="text-muted text-sm">{t('goal.books')}</span>
      </div>
      <p className="text-[13px] text-muted leading-relaxed">{t('goal.hint')}</p>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={!isValid || change.isPending}
          className={`${SMALL_MAIN_BUTTON} px-5`}
        >
          {t('goal.save')}
        </button>
        <button type="button" className={`${SMALL_OTHER_BUTTON} px-5`} onClick={onDone}>
          {t('goal.cancel')}
        </button>
        {target !== undefined && (
          <button
            type="button"
            disabled={change.isPending}
            className={`${SMALL_OTHER_BUTTON} px-5`}
            onClick={() => change.mutate(undefined, { onSuccess: onDone })}
          >
            {t('goal.remove')}
          </button>
        )}
      </div>
      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('goal.failed')}
        </p>
      )}
    </form>
  );
}
