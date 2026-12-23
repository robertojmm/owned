import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Uuid } from '@owned/domain-driven-design-domain';
import type { ReadingPrimitives } from '@owned/reading-domain';
import type { ReadingChange } from '@owned/sync-protocol';

import { useKeptShelves } from '../../collection/api';
import { findEntries } from '../../collection/check-shelves';
import {
  ROUND_BUTTON,
  SMALL_MAIN_BUTTON,
  SMALL_OTHER_BUTTON,
} from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { useChangeReading, useReadings } from '../api';
import { finishOn, formatDay, formatDays, toDay } from '../days';
import { progressOf } from '../progress';
import type { BookReadings } from '../types';
import { RatingField } from './rating-field';
import { ReadingForm } from './reading-form';
import { ReadingProgress } from './reading-progress';

interface ReadingPanelProps {
  userId: string;
  bookId?: string;
}

interface Draft {
  title: 'start' | 'finish' | 'alreadyRead' | 'edit';
  reading: ReadingPrimitives;
}

export function ReadingPanel({ userId, bookId }: ReadingPanelProps) {
  const shelves = useKeptShelves(userId);
  const readings = useReadings(userId);
  const isOwned = shelves && bookId && findEntries(shelves.owned, { bookId }).length > 0;

  if (!isOwned || !readings.data) {
    return null;
  }

  const isbn = shelves.owned
    .find(book => book.bookId === bookId)
    ?.entries.find(entry => entry.isbn)?.isbn;

  return (
    <Panel
      key={bookId}
      userId={userId}
      isbn={isbn}
      book={
        readings.data.find(book => book.bookId === bookId) ?? {
          bookId,
          status: 'to-read',
          readings: [],
        }
      }
    />
  );
}

function Panel({ userId, book, isbn }: { userId: string; book: BookReadings; isbn?: string }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Draft>();
  const change = useChangeReading(userId);
  const { bookId, status, rating, readings } = book;
  const current = readings.find(({ isFinished }) => !isFinished);
  const finished = readings.filter(({ isFinished }) => isFinished);
  const today = toDay(new Date());

  const open = (title: Draft['title'], reading: ReadingPrimitives) => {
    change.reset();
    setDraft({ title, reading });
  };
  const add = (title: Draft['title'], dates: Omit<ReadingPrimitives, 'id'>) =>
    open(title, { id: Uuid.generate().toPrimitives(), ...dates });
  const apply = (value: ReadingChange) =>
    change.mutate(value, { onSuccess: () => setDraft(undefined) });
  const isLastFinished = draft?.reading.isFinished && finished.length === 1;

  return (
    <section
      aria-label={t('reading.title')}
      aria-busy={change.isPending}
      className="flex flex-col gap-3.5 rounded-[20px] border border-line bg-surface p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display font-medium text-[22px]">{t('reading.title')}</h2>
        <span
          role="status"
          className={`rounded-full px-3 py-1 font-semibold text-[13px] ${
            status === 'reading'
              ? 'bg-other/12 text-other'
              : status === 'read'
                ? 'bg-owned/12 text-owned'
                : 'bg-ink/10'
          }`}
        >
          {t(`reading.status.${status}`)}
        </span>
      </div>

      {draft ? (
        <ReadingForm
          key={draft.reading.id}
          title={t(`reading.forms.${draft.title}`)}
          reading={draft.reading}
          isPending={change.isPending}
          isWrong={change.isError}
          removeHint={isLastFinished && rating ? t('reading.removeReadingHint') : undefined}
          onSave={reading => apply({ type: 'save-reading', bookId, reading })}
          onRemove={
            draft.title === 'edit'
              ? () => apply({ type: 'remove-reading', bookId, readingId: draft.reading.id })
              : undefined
          }
          onCancel={() => setDraft(undefined)}
        />
      ) : (
        <div className="flex flex-col gap-3.5">
          {current && (
            <ReadingProgress
              userId={userId}
              bookId={bookId}
              reading={current}
              isbn={isbn}
              onFinish={() => open('finish', finishOn(current, today))}
            />
          )}
          <div className="flex flex-wrap gap-2.5">
            {current ? (
              !progressOf(current)?.isAtTheEnd && (
                <button
                  type="button"
                  className={`flex-1 ${SMALL_MAIN_BUTTON}`}
                  onClick={() => open('finish', finishOn(current, today))}
                >
                  {t('reading.finish')}
                </button>
              )
            ) : (
              <button
                type="button"
                className={`flex-1 whitespace-nowrap ${finished.length ? SMALL_OTHER_BUTTON : SMALL_MAIN_BUTTON}`}
                onClick={() => add('start', { isFinished: false, startedOn: today })}
              >
                {t(finished.length ? 'reading.startAgain' : 'reading.start')}
              </button>
            )}
            <button
              type="button"
              className={`flex-1 whitespace-nowrap ${SMALL_OTHER_BUTTON}`}
              onClick={() => add('alreadyRead', { isFinished: true })}
            >
              {t(readings.length ? 'reading.addPast' : 'reading.alreadyRead')}
            </button>
          </div>
        </div>
      )}

      {finished.length > 0 && (
        <RatingField
          rating={rating}
          isDisabled={change.isPending}
          onChange={value =>
            change.mutate(
              value ? { type: 'rate', bookId, rating: value } : { type: 'unrate', bookId },
            )
          }
        />
      )}

      {readings.length > 0 && (
        <ul
          aria-label={t('reading.readings')}
          className="flex flex-col border-line border-t pt-1.5"
        >
          {readings.map(reading => (
            <li key={reading.id} className="flex min-h-11 items-center justify-between gap-3">
              <ReadingDates reading={reading} />
              <button
                type="button"
                aria-label={t('reading.forms.edit')}
                className={`-mr-2 text-muted ${ROUND_BUTTON}`}
                onClick={() => open('edit', reading)}
              >
                <Icon name="pen" className="size-[18px]" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {change.isError && !draft && (
        <p role="alert" className="text-accent text-sm">
          {t('collection.changeFailed')}
        </p>
      )}

      {readings.length > 0 && (
        <p className="flex gap-2 text-[13px] text-muted">
          <Icon name="eye" className="mt-0.5 size-4" />
          {t('reading.privacy')}
        </p>
      )}
    </section>
  );
}

function ReadingDates({ reading }: { reading: ReadingPrimitives }) {
  const { t, i18n } = useTranslation();
  const { isFinished, startedOn, finishedOn } = reading;
  const language = i18n.resolvedLanguage ?? 'en';

  return (
    <span className="text-sm">
      {startedOn && finishedOn
        ? formatDays(startedOn, finishedOn, language)
        : finishedOn
          ? t('reading.finishedAt', { date: formatDay(finishedOn, language) })
          : startedOn
            ? t(isFinished ? 'reading.startedAt' : 'reading.readingSince', {
                date: formatDay(startedOn, language),
              })
            : t(isFinished ? 'reading.withoutDates' : 'reading.readingWithoutDate')}
    </span>
  );
}
