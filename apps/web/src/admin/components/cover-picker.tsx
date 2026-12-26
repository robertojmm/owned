import { useTranslation } from 'react-i18next';

import { ApiError } from '../../api/client';
import { BookCover } from '../../books/components/book-cover';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { adminProblemOf, type CatalogEdition, useChooseCover, useCoverChoices } from '../api';
import { ALERT } from './admin-styles';

interface CoverPickerProps {
  edition: CatalogEdition;
  author?: string;
  onDone: () => void;
}

export function CoverPicker({ edition, author, onDone }: CoverPickerProps) {
  const { t } = useTranslation();
  const choices = useCoverChoices(edition.isbn);
  const choose = useChooseCover(edition.isbn);
  const pick = (lenderIsbn?: string) => choose.mutate(lenderIsbn, { onSuccess: onDone });

  return (
    <div className="flex flex-col gap-3 rounded-[14px] bg-raised p-3.5">
      <p className="text-muted text-sm leading-relaxed">{t('admin.catalog.coverWhat')}</p>
      {choices.isPending && (
        <p className="text-muted text-sm">{t('admin.catalog.coversLoading')}</p>
      )}
      {choices.isError && (
        <p role="alert" className={ALERT}>
          {t(`admin.problems.${adminProblemOf(choices.error)}`)}
        </p>
      )}
      {choices.data && choices.data.lenders.length === 0 && (
        <p className="text-muted text-sm">{t('admin.catalog.noCovers')}</p>
      )}
      {choices.data && choices.data.lenders.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-3">
          {choices.data.lenders.map(lender => {
            const isCurrent = lender.coverUrl === choices.data.coverUrl;

            return (
              <li key={lender.isbn}>
                <button
                  type="button"
                  aria-pressed={isCurrent}
                  disabled={choose.isPending || isCurrent}
                  className={`flex w-full cursor-pointer flex-col gap-1.5 rounded-[12px] p-1.5 text-left disabled:cursor-default ${
                    isCurrent ? 'bg-owned/15 ring-2 ring-owned' : 'hover:bg-surface'
                  }`}
                  onClick={() => pick(lender.isbn)}
                >
                  <BookCover
                    url={lender.coverUrl}
                    title={lender.title}
                    author={author}
                    isSmall
                    className="w-full"
                  />
                  <span className="text-[12px] text-muted leading-tight">
                    {[lender.language?.toUpperCase(), lender.publishedYear, lender.publisher]
                      .filter(Boolean)
                      .join(' · ') || lender.isbn}
                  </span>
                  {isCurrent && (
                    <span className="font-semibold text-[12px] text-owned">
                      {t('admin.catalog.coverCurrent')}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {choices.data?.isCoverChosen && (
          <button
            type="button"
            className={SMALL_OTHER_BUTTON}
            disabled={choose.isPending}
            onClick={() => pick(undefined)}
          >
            {t('admin.catalog.coverRestore')}
          </button>
        )}
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={onDone}>
          {t('admin.cancel')}
        </button>
      </div>
      {choose.isError && (
        <p role="alert" className={ALERT}>
          {choose.error instanceof ApiError && choose.error.status === 422
            ? t('admin.catalog.coverGone')
            : t(`admin.problems.${adminProblemOf(choose.error)}`)}
        </p>
      )}
    </div>
  );
}
