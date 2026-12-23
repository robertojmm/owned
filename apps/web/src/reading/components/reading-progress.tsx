import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MAX_BOOK_PAGES, type ReadingPrimitives } from '@owned/reading-domain';

import { useEditionPages } from '../../books/api';
import {
  FIELD_BOX,
  FIELD_INPUT,
  SMALL_MAIN_BUTTON,
  SMALL_OTHER_BUTTON,
} from '../../components/button-styles';
import { useChangeReading } from '../api';
import { progressOf } from '../progress';

interface ReadingProgressProps {
  userId: string;
  bookId: string;
  reading: ReadingPrimitives;
  isbn?: string;
  onFinish: () => void;
}

export function ReadingProgress({ userId, bookId, reading, isbn, onFinish }: ReadingProgressProps) {
  const { t, i18n } = useTranslation();
  const [isEditing, setIsEditing] = useState(false);
  const change = useChangeReading(userId);
  const progress = progressOf(reading);
  const knownPages = useEditionPages(isEditing ? isbn : undefined, i18n.resolvedLanguage ?? 'en');

  return (
    <div className="flex flex-col gap-2.5">
      {progress && (
        <div className="flex flex-col gap-1.5">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
            aria-label={t('reading.progress.label')}
            className="h-2 overflow-hidden rounded-full bg-raised"
          >
            <div
              className={`h-full rounded-full ${progress.isAtTheEnd ? 'bg-owned' : 'bg-other'}`}
              style={{ width: `${Math.max(progress.percent, progress.page > 0 ? 2 : 0)}%` }}
            />
          </div>
          <span className="text-[13px] text-muted">
            {t('reading.progress.at', { ...progress })}
          </span>
        </div>
      )}
      {isEditing ? (
        <ProgressForm
          key={knownPages.data ?? 'unknown'}
          reading={reading}
          knownPages={knownPages.data}
          isPending={change.isPending}
          isWrong={change.isError}
          onSave={(page, pages) =>
            change.mutate(
              { type: 'save-reading', bookId, reading: { ...reading, page, pages } },
              { onSuccess: () => setIsEditing(false) },
            )
          }
          onCancel={() => setIsEditing(false)}
        />
      ) : progress?.isAtTheEnd ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">{t('reading.progress.atTheEnd')}</span>
          <button type="button" className={`${SMALL_MAIN_BUTTON} px-4`} onClick={onFinish}>
            {t('reading.progress.finished')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`self-start ${SMALL_OTHER_BUTTON} px-4`}
          onClick={() => {
            change.reset();
            setIsEditing(true);
          }}
        >
          {t(progress ? 'reading.progress.update' : 'reading.progress.add')}
        </button>
      )}
    </div>
  );
}

interface ProgressFormProps {
  reading: ReadingPrimitives;
  knownPages?: number;
  isPending: boolean;
  isWrong: boolean;
  onSave: (page: number, pages: number) => void;
  onCancel: () => void;
}

function ProgressForm({
  reading,
  knownPages,
  isPending,
  isWrong,
  onSave,
  onCancel,
}: ProgressFormProps) {
  const { t } = useTranslation();
  const [page, setPage] = useState(reading.page?.toString() ?? '');
  const [pages, setPages] = useState((reading.pages ?? knownPages)?.toString() ?? '');
  const pageNumber = Number(page);
  const pagesNumber = Number(pages);
  const isValid =
    page !== '' &&
    pages !== '' &&
    Number.isInteger(pageNumber) &&
    Number.isInteger(pagesNumber) &&
    pagesNumber >= 1 &&
    pagesNumber <= MAX_BOOK_PAGES &&
    pageNumber >= 0 &&
    pageNumber <= pagesNumber;

  const save = (event: FormEvent) => {
    event.preventDefault();

    if (isValid) {
      onSave(pageNumber, pagesNumber);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor={`page-${reading.id}`}>{t('reading.progress.page')}</label>
        <div className={`${FIELD_BOX} h-11 w-24 px-3`}>
          <input
            id={`page-${reading.id}`}
            type="number"
            inputMode="numeric"
            min={0}
            max={pagesNumber || MAX_BOOK_PAGES}
            value={page}
            onChange={event => setPage(event.target.value)}
            className={FIELD_INPUT}
          />
        </div>
        <label htmlFor={`pages-${reading.id}`}>{t('reading.progress.of')}</label>
        <div className={`${FIELD_BOX} h-11 w-24 px-3`}>
          <input
            id={`pages-${reading.id}`}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_BOOK_PAGES}
            value={pages}
            onChange={event => setPages(event.target.value)}
            className={FIELD_INPUT}
          />
        </div>
        <span>{t('reading.progress.pages')}</span>
      </div>
      <p className="text-[13px] text-muted leading-relaxed">
        {t(knownPages && !reading.pages ? 'reading.progress.knownHint' : 'reading.progress.hint')}
      </p>
      {(isWrong || (page !== '' && pages !== '' && !isValid)) && (
        <p role="alert" className="text-accent text-sm">
          {t('reading.progress.wrong')}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={!isValid || isPending}
          className={`${SMALL_MAIN_BUTTON} px-5`}
        >
          {t('reading.save')}
        </button>
        <button type="button" className={`${SMALL_OTHER_BUTTON} px-5`} onClick={onCancel}>
          {t('reading.progress.cancel')}
        </button>
      </div>
    </form>
  );
}
