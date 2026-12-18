import { useTranslation } from 'react-i18next';

import { SearchForm } from '../../books/components/search-form';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon, type IconName } from '../../components/icon';
import { Notice } from '../../components/notice';
import type { Tone } from '../../components/status-badge';
import { useIsOnline } from '../../pwa/use-is-online';
import { type CollectionChange, useChangeCollection, useCheck } from '../api';
import { getActions } from '../get-actions';
import type { BookLabel, BookToCheck, CheckResult } from '../types';

const BLOCKS: Record<Tone, { box: string; icon: string; title: string }> = {
  owned: { box: 'border-owned/35 bg-owned/8', icon: 'bg-owned/15 text-owned', title: 'text-owned' },
  other: { box: 'border-other/35 bg-other/8', icon: 'bg-other/15 text-other', title: 'text-other' },
  wanted: {
    box: 'border-wanted/35 bg-wanted/8',
    icon: 'bg-wanted/15 text-wanted',
    title: 'text-wanted',
  },
  neutral: { box: 'border-line bg-surface', icon: 'bg-raised text-ink', title: 'text-ink' },
};

const OWN_LABELS = {
  'this-edition': 'collection.own',
  'not-owned': 'collection.own',
  'another-edition': 'collection.ownThisEdition',
  'unknown-edition': 'collection.itIsMyEdition',
} as const;

const BLOCK = 'flex flex-col gap-3 rounded-[20px] border p-4';

interface OwnershipPanelProps {
  userId: string;
  book: BookToCheck;
  label?: BookLabel;
  canChooseEdition?: boolean;
  isOnlyForKept?: boolean;
}

export function OwnershipPanel({
  userId,
  book,
  label,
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
      <Answer
        userId={userId}
        book={book}
        label={label}
        canChooseEdition={canChooseEdition}
        check={check.data}
        isFromDevice={check.isFromDevice}
      />
    );
  }
  if (check.isError && !check.isFetching) {
    return (
      <Notice
        title={t('collection.checkFailed')}
        hint={t('books.problems.unexpected.hint')}
        onRetry={() => check.refetch()}
      />
    );
  }

  return (
    <p role="status" className={`${BLOCK} border-line text-muted`}>
      {t('collection.checking')}
    </p>
  );
}

function Answer({
  userId,
  book,
  label,
  canChooseEdition,
  check,
  isFromDevice,
}: OwnershipPanelProps & { check: CheckResult; isFromDevice: boolean }) {
  const { t } = useTranslation();
  const change = useChangeCollection(userId);
  const isOnline = useIsOnline();
  const actions = getActions(check, book);
  const isEdition = book.isbn !== undefined;
  const isOwned = check.ownership !== 'not-owned';
  const isUnknown = isFromDevice && !isOwned && !book.bookId;
  const headline = isOwned && !isEdition ? 'unknown-edition' : check.ownership;
  const [tone, icon] = look(headline, check.isWanted, isEdition);
  const style = BLOCKS[tone];
  const otherIsbns = check.ownedBooks
    .map(({ isbn }) => isbn)
    .filter(isbn => isbn && isbn !== book.isbn)
    .join(', ');
  const hints = [
    isUnknown && t('pwa.maybeAnotherEdition'),
    !isFromDevice &&
      !book.bookId &&
      t(isOwned || check.isWanted ? 'collection.pendingSaved' : 'collection.pendingHint'),
    check.ownership === 'unknown-edition' &&
      (isEdition || canChooseEdition) &&
      t(isEdition ? 'collection.unknownEditionHint' : 'collection.chooseEditionHint'),
    otherIsbns &&
      t(check.ownership === 'this-edition' ? 'collection.alsoOwned' : 'collection.otherEditions', {
        isbns: otherIsbns,
      }),
    check.isWanted && isOwned && t('collection.isWanted'),
  ].filter(hint => typeof hint === 'string');

  const buttons = [
    actions.canOwn && option(t(OWN_LABELS[check.ownership]), { type: 'own', ...book, label }),
    actions.canWantAnyEdition &&
      option(t('collection.want'), { type: 'want', bookId: book.bookId, label }),
    actions.canWantThisEdition &&
      option(t('collection.wantThisEdition'), { type: 'want', ...book }),
    actions.entriesToUnwant.length > 0 &&
      option(t('collection.unwant'), { type: 'unwant', ids: actions.entriesToUnwant }),
    actions.entriesToDisown.length > 0 &&
      option(t('collection.disown'), { type: 'disown', ids: actions.entriesToDisown }),
  ].filter(button => button !== false);

  return (
    <section
      aria-label={t('collection.title')}
      aria-busy={change.isPending}
      className={`${BLOCK} ${style.box}`}
    >
      <div role="status" className="flex items-start gap-3">
        <span
          className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${style.icon}`}
        >
          <Icon name={icon} strokeWidth={2} />
        </span>
        <span className="flex flex-col gap-1">
          <span className={`font-semibold text-[17px] ${style.title}`}>
            {!isOwned && check.isWanted
              ? t('collection.inWishes')
              : t(
                  isFromDevice && !isOwned ? 'pwa.notOnDevice' : `collection.ownership.${headline}`,
                )}
          </span>
          {hints.map(hint => (
            <span key={hint} className="text-sm leading-snug">
              {hint}
            </span>
          ))}
        </span>
      </div>

      {isUnknown && <SearchForm initialText="" placeholder={t('pwa.searchByTitle')} />}

      {buttons.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {buttons.map(({ text, value }, index) => (
            <button
              key={text}
              type="button"
              disabled={change.isPending || !isOnline}
              className={`min-w-[40%] flex-1 ${
                index === 0 && (value.type === 'own' || value.type === 'want')
                  ? SMALL_MAIN_BUTTON
                  : SMALL_OTHER_BUTTON
              }`}
              onClick={() => change.mutate(value)}
            >
              {text}
            </button>
          ))}
        </div>
      )}

      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('collection.changeFailed')}
        </p>
      )}
    </section>
  );
}

function look(
  headline: CheckResult['ownership'],
  isWanted: boolean,
  isEdition: boolean,
): [Tone, IconName] {
  switch (headline) {
    case 'this-edition':
      return ['owned', 'check'];
    case 'another-edition':
      return ['other', 'swap'];
    case 'unknown-edition':
      return isEdition ? ['other', 'info'] : ['owned', 'check'];
    case 'not-owned':
      return isWanted ? ['wanted', 'heart'] : ['neutral', 'plus'];
  }
}

function option(text: string, value: CollectionChange) {
  return { text, value };
}
