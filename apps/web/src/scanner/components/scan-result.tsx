import { useTranslation } from 'react-i18next';

import { useEdition } from '../../books/api';
import { BookCover } from '../../books/components/book-cover';
import { SearchForm } from '../../books/components/search-form';
import { getLookupProblem } from '../../books/lookup-problem';
import { useCheck, useKeptShelves } from '../../collection/api';
import { findOnShelves } from '../../collection/check-shelves';
import type { CheckResult } from '../../collection/types';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { StatusBadge } from '../../components/status-badge';
import { useIsOnline } from '../../pwa/use-is-online';

interface ScanResultProps {
  userId: string;
  isbn: string;
  onSee: () => void;
  onNext: () => void;
}

export function ScanResult({ userId, isbn, onSee, onNext }: ScanResultProps) {
  const { t } = useTranslation();
  const isOnline = useIsOnline();
  const edition = useEdition(isbn);
  const check = useCheck(userId, { bookId: edition.data?.book.id, isbn });
  const problem = edition.error && !edition.isFetching ? getLookupProblem(edition.error) : null;
  const shelves = useKeptShelves(userId);
  const kept = shelves && findOnShelves(shelves, { isbn });
  const title = edition.data?.title ?? kept?.title;
  const authors = edition.data?.book.authors ?? kept?.authors ?? [];
  const isMissing = check.isFromDevice && check.data?.ownership === 'not-owned';

  return (
    <section
      aria-live="polite"
      className="absolute inset-x-3 bottom-3 flex flex-col gap-3.5 rounded-3xl border border-line bg-surface p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.5)]"
    >
      <div className="flex gap-3.5">
        {title ? (
          <BookCover
            url={edition.data?.coverUrl ?? kept?.coverUrl}
            title={title}
            author={authors[0]}
            className="w-[60px] shrink-0"
          />
        ) : (
          <span className="aspect-2/3 w-[60px] shrink-0 rounded-[8px] border border-line border-dashed" />
        )}
        <div className="flex min-w-0 flex-col justify-center gap-1.5">
          {check.data && (edition.data || check.isFromDevice) && (
            <Answer check={check.data} isFromDevice={check.isFromDevice} />
          )}
          <h2 className="font-display font-semibold text-[22px] leading-tight">
            {title ?? `ISBN ${isbn}`}
          </h2>
          <p className="text-[13px] text-muted">
            {title
              ? [authors.join(', '), check.data && detailOf(check.data, t)]
                  .filter(Boolean)
                  .join(' · ')
              : isMissing
                ? t('pwa.maybeAnotherEdition')
                : problem
                  ? t(isOnline ? `books.problems.${problem}.title` : 'pwa.noConnection')
                  : t('books.looking')}
          </p>
        </div>
      </div>
      {isMissing && !title && <SearchForm initialText="" placeholder={t('pwa.searchByTitle')} />}
      <div className="flex gap-2.5">
        <button type="button" className={`flex-1 ${SMALL_OTHER_BUTTON}`} onClick={onSee}>
          {t('scanner.see')}
        </button>
        <button
          type="button"
          className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full bg-ink font-semibold text-sm text-surface-deep hover:bg-ink/90"
          onClick={onNext}
        >
          {t('scanner.scanAnother')}
        </button>
      </div>
    </section>
  );
}

function Answer({ check, isFromDevice }: { check: CheckResult; isFromDevice: boolean }) {
  const { t } = useTranslation();

  switch (check.ownership) {
    case 'this-edition':
      return (
        <StatusBadge tone="owned" icon="check">
          {t('status.owned')}
        </StatusBadge>
      );
    case 'another-edition':
      return (
        <StatusBadge tone="other" icon="swap">
          {t('status.otherEdition')}
        </StatusBadge>
      );
    case 'unknown-edition':
      return (
        <StatusBadge tone="other" icon="info">
          {t('collection.ownership.unknown-edition')}
        </StatusBadge>
      );
    case 'not-owned':
      return check.isWanted ? (
        <StatusBadge tone="wanted" icon="heart">
          {t('status.wanted')}
        </StatusBadge>
      ) : (
        <StatusBadge tone="neutral" icon="plus">
          {t(isFromDevice ? 'pwa.notOnDevice' : 'collection.ownership.not-owned')}
        </StatusBadge>
      );
  }
}

function detailOf(
  check: CheckResult,
  t: ReturnType<typeof useTranslation>['t'],
): string | undefined {
  return check.ownership === 'this-edition' ? t('scanner.sameEdition') : undefined;
}
