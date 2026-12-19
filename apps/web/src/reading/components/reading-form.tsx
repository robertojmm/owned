import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ReadingPrimitives } from '@owned/reading-domain';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { TextField } from '../../components/text-field';
import { toDay } from '../days';

interface ReadingFormProps {
  title: string;
  reading: ReadingPrimitives;
  isPending: boolean;
  isWrong: boolean;
  removeHint?: string;
  onSave: (reading: ReadingPrimitives) => void;
  onRemove?: () => void;
  onCancel: () => void;
}

export function ReadingForm({
  title,
  reading,
  isPending,
  isWrong,
  removeHint,
  onSave,
  onRemove,
  onCancel,
}: ReadingFormProps) {
  const { t } = useTranslation();
  const [startedOn, setStartedOn] = useState(reading.startedOn ?? '');
  const [finishedOn, setFinishedOn] = useState(reading.finishedOn ?? '');
  const today = toDay(new Date());

  const save = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...reading, startedOn, finishedOn: reading.isFinished ? finishedOn : undefined });
  };

  return (
    <form
      aria-label={title}
      className="flex flex-col gap-3.5 rounded-2xl border border-line bg-surface-deep p-4"
      onSubmit={save}
    >
      <h3 className="font-semibold">{title}</h3>
      <div className={`grid gap-3 ${reading.isFinished ? 'sm:grid-cols-2' : ''}`}>
        <TextField
          label={t('reading.startedOn')}
          type="date"
          required={false}
          max={finishedOn || today}
          value={startedOn}
          onChange={event => setStartedOn(event.target.value)}
        />
        {reading.isFinished && (
          <TextField
            label={t('reading.finishedOn')}
            type="date"
            required={false}
            min={startedOn || undefined}
            max={today}
            value={finishedOn}
            onChange={event => setFinishedOn(event.target.value)}
          />
        )}
      </div>
      <p className="text-[13px] text-muted">{t('reading.datesHint')}</p>
      {isWrong && (
        <p role="alert" className="text-accent text-sm">
          {t('reading.failed')}
        </p>
      )}
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" disabled={isPending} className={SMALL_MAIN_BUTTON}>
          {t('reading.save')}
        </button>
        <button
          type="button"
          disabled={isPending}
          className={SMALL_OTHER_BUTTON}
          onClick={onCancel}
        >
          {t('common.cancel')}
        </button>
      </div>
      {onRemove && (
        <div className="flex flex-col items-start gap-1 border-line border-t pt-2">
          <button
            type="button"
            disabled={isPending}
            className="h-11 cursor-pointer font-medium text-sm text-wanted underline underline-offset-4"
            onClick={onRemove}
          >
            {t('reading.removeReading')}
          </button>
          {removeHint && <p className="text-[13px] text-muted">{removeHint}</p>}
        </div>
      )}
    </form>
  );
}
