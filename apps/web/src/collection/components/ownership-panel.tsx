import { useTranslation } from 'react-i18next';

import { Notice } from '../../components/notice';
import { type CollectionChange, useChangeCollection, useCheck } from '../api';
import { getActions } from '../get-actions';
import type { BookToCheck, CheckResult, Ownership } from '../types';

const STYLES: Record<Ownership, string> = {
  'this-edition': 'border-accent bg-accent/15',
  'unknown-edition': 'border-accent/60 bg-accent/5',
  'another-edition': 'border-accent/60 bg-accent/5',
  'not-owned': 'border-ink/20 bg-surface-deep/60',
};

const OWN_LABELS = {
  'this-edition': 'collection.own',
  'not-owned': 'collection.own',
  'another-edition': 'collection.ownThisEdition',
  'unknown-edition': 'collection.itIsMyEdition',
} as const;

const PANEL = 'mb-8 rounded-3xl border-2 p-5 sm:p-6';
const BUTTON = 'cursor-pointer rounded-full px-5 py-2.5 font-semibold disabled:opacity-60';
const MAIN_BUTTON = `${BUTTON} bg-accent text-surface-deep shadow hover:brightness-110`;
const OTHER_BUTTON = `${BUTTON} border border-ink/40 hover:bg-ink/10`;

interface OwnershipPanelProps {
  userId: string;
  book: BookToCheck;
  canChooseEdition?: boolean;
  isOnlyForKept?: boolean;
}

export function OwnershipPanel({
  userId,
  book,
  canChooseEdition = true,
  isOnlyForKept = false,
}: OwnershipPanelProps) {
  const { t } = useTranslation();
  const check = useCheck(userId, book);
  const isKept = check.data && (check.data.ownership !== 'not-owned' || check.data.isWanted);

  if (isOnlyForKept && !isKept) {
    return null;
  }

  if (check.data) {
    return (
      <Answer userId={userId} book={book} canChooseEdition={canChooseEdition} check={check.data} />
    );
  }
  if (check.isError && !check.isFetching) {
    return (
      <div className="mb-8">
        <Notice
          title={t('collection.checkFailed')}
          hint={t('books.problems.unexpected.hint')}
          onRetry={() => check.refetch()}
        />
      </div>
    );
  }

  return (
    <p role="status" className={`border-ink/20 text-ink/75 ${PANEL}`}>
      {t('collection.checking')}
    </p>
  );
}

function Answer({
  userId,
  book,
  canChooseEdition,
  check,
}: OwnershipPanelProps & { check: CheckResult }) {
  const { t } = useTranslation();
  const change = useChangeCollection(userId);
  const actions = getActions(check, book);
  const isEdition = book.isbn !== undefined;
  const isOwned = check.ownership !== 'not-owned';
  const headline = isOwned && !isEdition ? 'unknown-edition' : check.ownership;
  const otherIsbns = check.ownedBooks
    .map(({ isbn }) => isbn)
    .filter(isbn => isbn && isbn !== book.isbn)
    .join(', ');

  const button = (label: string, className: string, value: CollectionChange) => (
    <button
      type="button"
      disabled={change.isPending}
      className={className}
      onClick={() => change.mutate(value)}
    >
      {label}
    </button>
  );

  return (
    <section
      aria-label={t('collection.title')}
      aria-busy={change.isPending}
      className={`${PANEL} ${STYLES[check.ownership]}`}
    >
      <div role="status">
        <h2 className="font-display text-3xl">{t(`collection.ownership.${headline}`)}</h2>
        {!book.bookId && (
          <p className="mt-1 text-ink/80">
            {t(isOwned || check.isWanted ? 'collection.pendingSaved' : 'collection.pendingHint')}
          </p>
        )}
        {check.ownership === 'unknown-edition' && (isEdition || canChooseEdition) && (
          <p className="mt-1 text-ink/80">
            {t(isEdition ? 'collection.unknownEditionHint' : 'collection.chooseEditionHint')}
          </p>
        )}
        {otherIsbns && (
          <p className="mt-1 text-ink/80">
            {t(
              check.ownership === 'this-edition'
                ? 'collection.alsoOwned'
                : 'collection.otherEditions',
              { isbns: otherIsbns },
            )}
          </p>
        )}
        {check.isWanted && (
          <p className="mt-1 font-semibold text-accent">{t('collection.isWanted')}</p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {actions.canOwn &&
          button(t(OWN_LABELS[check.ownership]), MAIN_BUTTON, { type: 'own', ...book })}
        {actions.canWantAnyEdition &&
          button(t('collection.want'), OTHER_BUTTON, { type: 'want', bookId: book.bookId })}
        {actions.canWantThisEdition &&
          button(t('collection.wantThisEdition'), OTHER_BUTTON, { type: 'want', ...book })}
        {actions.entriesToUnwant.length > 0 &&
          button(t('collection.unwant'), OTHER_BUTTON, {
            type: 'unwant',
            ids: actions.entriesToUnwant,
          })}
        {actions.entriesToDisown.length > 0 &&
          button(t('collection.disown'), OTHER_BUTTON, {
            type: 'disown',
            ids: actions.entriesToDisown,
          })}
      </div>

      {change.isError && (
        <p role="alert" className="mt-4 text-accent text-sm">
          {t('collection.changeFailed')}
        </p>
      )}
    </section>
  );
}
