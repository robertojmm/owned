import { useTranslation } from 'react-i18next';

import { useEditionFormat } from '../../books/api';
import { SearchForm } from '../../books/components/search-form';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon, type IconName } from '../../components/icon';
import { Notice } from '../../components/notice';
import type { Tone } from '../../components/status-badge';
import { useChangeCollection, useCheck } from '../api';
import { getActions } from '../get-actions';
import type { BookLabel, BookToCheck, CheckResult, CollectionChange, Format } from '../types';
import { FormatPicker } from './format-picker';

const BLOCKS: Record<Tone, { box: string; icon: string; title: string }> = {
  owned: { box: 'border-owned/35 bg-owned/8', icon: 'bg-owned/15 text-owned', title: 'text-owned' },
  ebook: { box: 'border-ebook/38 bg-ebook/7', icon: 'bg-ebook/18 text-ebook', title: 'text-ebook' },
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
  const { t, i18n } = useTranslation();
  const change = useChangeCollection(userId);
  const actions = getActions(check, book);
  const editionFormat = useEditionFormat(book.isbn, i18n.language);
  const suggested: Format[] | undefined = editionFormat.data === 'ebook' ? ['ebook'] : undefined;
  const kept =
    actions.entriesToDisown.length === 1
      ? check.ownedBooks.find(entry => entry.isbn === book.isbn)
      : undefined;
  const keptFormats = kept?.formats ?? ['paper'];
  const isEbookOnly = kept !== undefined && keptFormats.length === 1 && keptFormats[0] === 'ebook';
  const isEdition = book.isbn !== undefined;
  const isOwned = check.ownership !== 'not-owned';
  const isUnknown = isFromDevice && !isOwned && !book.bookId;
  const headline = isOwned && !isEdition ? 'unknown-edition' : check.ownership;
  const [tone, icon] = isEbookOnly
    ? (['ebook', 'ebook'] as const)
    : look(headline, check.isWanted, isEdition);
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
    actions.canOwn &&
      option(t(OWN_LABELS[check.ownership]), {
        type: 'own',
        ...book,
        label,
        formats: suggested,
      }),
    actions.canWantAnyEdition &&
      option(t('collection.want'), { type: 'want', bookId: book.bookId, label }),
    actions.canWantThisEdition &&
      option(t('collection.wantThisEdition'), { type: 'want', ...book, label }),
    actions.entriesToUnwant.length > 0 &&
      option(t('collection.unwant'), { type: 'unwant', entries: actions.entriesToUnwant }),
    actions.entriesToDisown.length > 0 &&
      option(t('collection.disown'), { type: 'disown', entries: actions.entriesToDisown }),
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
            {isEbookOnly
              ? t('status.ebook')
              : !isOwned && check.isWanted
                ? t('collection.inWishes')
                : t(
                    isFromDevice && !isOwned
                      ? 'pwa.notOnDevice'
                      : `collection.ownership.${headline}`,
                  )}
          </span>
          {hints.map(hint => (
            <span key={hint} className="text-sm leading-snug">
              {hint}
            </span>
          ))}
        </span>
      </div>

      {kept && (
        <FormatPicker
          formats={keptFormats}
          isBusy={change.isPending}
          onChange={formats =>
            change.mutate({
              type: 'own',
              bookId: kept.bookId ?? book.bookId,
              isbn: kept.isbn,
              formats,
            })
          }
          onRemove={() => change.mutate({ type: 'disown', entries: actions.entriesToDisown })}
        />
      )}

      {isUnknown && <SearchForm initialText="" placeholder={t('pwa.searchByTitle')} />}

      {buttons.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {buttons.map(({ text, value }, index) => (
            <button
              key={text}
              type="button"
              disabled={change.isPending}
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
