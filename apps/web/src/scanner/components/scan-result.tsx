import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { useEdition } from '../../books/api';
import { BookCover } from '../../books/components/book-cover';
import { SearchForm } from '../../books/components/search-form';
import { getLookupProblem } from '../../books/lookup-problem';
import { useChangeCollection, useCheck, useKeptShelves } from '../../collection/api';
import { findOnShelves } from '../../collection/check-shelves';
import type { CheckResult, Format } from '../../collection/types';
import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { StatusBadge } from '../../components/status-badge';
import { useIsOnline } from '../../pwa/use-is-online';
import { playSound } from '../../sounds/play-sound';
import type { SoundName } from '../../sounds/sounds';

interface ScanResultProps {
  userId: string;
  isbn: string;
  onSee: () => void;
  onNext: () => void;
  onAnswer: (announcement: string) => void;
}

export function ScanResult({ userId, isbn, onSee, onNext, onAnswer }: ScanResultProps) {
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
  const answer =
    check.data && (edition.data || check.isFromDevice) ? soundOf(check.data) : undefined;
  const hasSounded = useRef(false);
  const change = useChangeCollection(userId);
  const bookId = edition.data?.book.id ?? kept?.bookId;
  const canAdd = check.data && (edition.data || check.isFromDevice);
  const missingFormats: Format[] =
    !canAdd || !check.data
      ? []
      : check.data.ownership === 'not-owned'
        ? ['paper', 'ebook']
        : isEbookOnly(check.data) && check.data.ownership === 'this-edition'
          ? ['paper']
          : [];
  const own = (format: Format) => {
    const formats: Format[] =
      check.data?.ownership === 'not-owned' ? [format] : [...(check.data?.formats ?? []), format];

    change.mutate({ type: 'own', bookId, isbn, formats });
  };

  useEffect(() => {
    if (answer && check.data && !hasSounded.current) {
      hasSounded.current = true;
      playSound(answer);
      onAnswer([t(labelOf(check.data, check.isFromDevice)), title].filter(Boolean).join(': '));
    }
  }, [answer]);

  return (
    <section
      aria-label={t('scanner.result')}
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
              ? [
                  authors.join(', '),
                  check.data &&
                    detailOf(check.data, t('scanner.sameEdition'), t('scanner.notOnPaper')),
                ]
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
      {missingFormats.length > 0 && !change.isSuccess && (
        <div className="flex flex-col gap-2">
          {missingFormats.length > 1 && (
            <span className="font-semibold text-[13px] text-muted">{t('scanner.addTo')}</span>
          )}
          <div className="grid auto-cols-fr grid-flow-col gap-2">
            {missingFormats.map(format => (
              <button
                key={format}
                type="button"
                disabled={change.isPending}
                className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] font-semibold text-[15px] disabled:opacity-60 ${
                  format === 'paper'
                    ? 'border-[1.5px] border-owned/55 bg-owned/10 text-ink hover:bg-owned/15'
                    : 'border-[1.5px] border-ebook/55 bg-ebook/10 text-ink hover:bg-ebook/15'
                }`}
                onClick={() => own(format)}
              >
                <Icon name={format} className="size-[19px]" strokeWidth={2} />
                {t(
                  missingFormats.length === 1
                    ? 'scanner.alsoOnPaper'
                    : format === 'paper'
                      ? 'scanner.ownOnPaper'
                      : 'scanner.ownAsEbook',
                )}
              </button>
            ))}
          </div>
        </div>
      )}
      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('collection.changeFailed')}
        </p>
      )}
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
  const label = t(labelOf(check, isFromDevice));

  if (check.ownership !== 'not-owned' && isEbookOnly(check)) {
    return (
      <StatusBadge tone="ebook" icon="ebook">
        {label}
      </StatusBadge>
    );
  }

  switch (check.ownership) {
    case 'this-edition':
      return (
        <StatusBadge tone="owned" icon="check">
          {label}
        </StatusBadge>
      );
    case 'another-edition':
      return (
        <StatusBadge tone="other" icon="swap">
          {label}
        </StatusBadge>
      );
    case 'unknown-edition':
      return (
        <StatusBadge tone="other" icon="info">
          {label}
        </StatusBadge>
      );
    case 'not-owned':
      return check.isWanted ? (
        <StatusBadge tone="wanted" icon="heart">
          {label}
        </StatusBadge>
      ) : (
        <StatusBadge tone="neutral" icon="plus">
          {label}
        </StatusBadge>
      );
  }
}

function isEbookOnly({ formats }: CheckResult): boolean {
  return formats.length === 1 && formats[0] === 'ebook';
}

function labelOf(check: CheckResult, isFromDevice: boolean) {
  if (check.ownership !== 'not-owned' && isEbookOnly(check)) {
    return 'status.ebook';
  }

  switch (check.ownership) {
    case 'this-edition':
      return 'status.owned';
    case 'another-edition':
      return 'status.otherEdition';
    case 'unknown-edition':
      return 'collection.ownership.unknown-edition';
    case 'not-owned':
      return check.isWanted
        ? 'status.wanted'
        : isFromDevice
          ? 'pwa.notOnDevice'
          : 'collection.ownership.not-owned';
  }
}

function soundOf(check: CheckResult): SoundName {
  if (check.ownership !== 'not-owned' && isEbookOnly(check)) {
    return 'edition';
  }

  switch (check.ownership) {
    case 'this-edition':
      return 'owned';
    case 'another-edition':
    case 'unknown-edition':
      return 'edition';
    case 'not-owned':
      return check.isWanted ? 'wished' : 'missing';
  }
}

function detailOf(check: CheckResult, sameEdition: string, notOnPaper: string): string | undefined {
  if (check.ownership !== 'not-owned' && isEbookOnly(check)) {
    return notOnPaper;
  }

  return check.ownership === 'this-edition' ? sameEdition : undefined;
}
