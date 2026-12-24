import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ApiError } from '../../api/client';
import { isDemo, useSession } from '../../auth/auth-client';
import type { Book, Edition } from '../../books/types';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import {
  type MySuggestion,
  useMySuggestions,
  useSuggestChange,
  useWithdrawSuggestion,
} from '../api';
import { ChangeList, changesOf } from './change-list';
import { CorrectionFields, readBook, readEdition } from './correction-fields';

const CATALOG_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BOX = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';
const ALERT = 'rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm leading-snug';

interface SuggestChangeProps {
  book: Book;
  edition?: Edition;
}

export function SuggestChange({ book, edition }: SuggestChangeProps) {
  const { data: session } = useSession();

  if (!book.isCommon || !CATALOG_ID.test(book.id) || !session || isDemo(session.user)) {
    return null;
  }

  return <Suggestions book={book} edition={edition} />;
}

function Suggestions({ book, edition }: SuggestChangeProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const mine = useMySuggestions(book.id).data ?? [];
  const here = mine.filter(suggestion => !suggestion.isbn || suggestion.isbn === edition?.isbn);
  const isReplacing = here.some(suggestion => (suggestion.isbn ?? '') === (edition?.isbn ?? ''));

  return (
    <div className="flex flex-col gap-3">
      {here.map(suggestion => (
        <PendingSuggestion key={suggestion.id} suggestion={suggestion} />
      ))}
      {isSent && !isOpen && (
        <p role="status" className="text-owned text-sm">
          {t('curation.suggest.sent')}
        </p>
      )}
      {isOpen ? (
        <SuggestionForm
          book={book}
          edition={edition}
          isReplacing={isReplacing}
          onClose={hasSent => {
            setIsOpen(false);
            setIsSent(hasSent);
          }}
        />
      ) : (
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-2 self-start font-medium text-accent text-sm"
          onClick={() => {
            setIsOpen(true);
            setIsSent(false);
          }}
        >
          <Icon name="pen" className="size-4" />
          {t('curation.suggest.open')}
        </button>
      )}
    </div>
  );
}

function PendingSuggestion({ suggestion }: { suggestion: MySuggestion }) {
  const { t } = useTranslation();
  const withdraw = useWithdrawSuggestion();
  const changes = changesOf(
    suggestion.changes.book && { proposed: suggestion.changes.book },
    suggestion.changes.edition && { proposed: suggestion.changes.edition },
  );

  return (
    <section className={BOX} aria-label={t('curation.suggest.pending')}>
      <h2 className="flex items-center gap-2 font-semibold text-[15px]">
        <Icon name="clock" className="size-[18px] text-muted" />
        {t('curation.suggest.pending')}
      </h2>
      <ChangeList
        changes={changes}
        hasParts={Boolean(suggestion.changes.book && suggestion.changes.edition)}
      />
      {suggestion.comment && (
        <p className="text-muted text-sm leading-relaxed">«{suggestion.comment}»</p>
      )}
      <button
        type="button"
        className={`${SMALL_OTHER_BUTTON} h-9 self-start px-4`}
        disabled={withdraw.isPending}
        onClick={() => withdraw.mutate(suggestion.id)}
      >
        {t('curation.suggest.withdraw')}
      </button>
      {withdraw.isError && (
        <p role="alert" className={ALERT}>
          {t('curation.problems.offline')}
        </p>
      )}
    </section>
  );
}

interface SuggestionFormProps extends SuggestChangeProps {
  isReplacing: boolean;
  onClose: (hasSent: boolean) => void;
}

function SuggestionForm({ book, edition, isReplacing, onClose }: SuggestionFormProps) {
  const { t } = useTranslation();
  const [authors, setAuthors] = useState(book.authors);
  const suggest = useSuggestChange();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const comment = String(form.get('comment') ?? '').trim();

    suggest.mutate(
      {
        bookId: book.id,
        isbn: edition?.isbn,
        book: readBook(form, authors),
        edition: edition && readEdition(form),
        comment: comment || undefined,
      },
      { onSuccess: () => onClose(true) },
    );
  };

  return (
    <form className={BOX} onSubmit={submit}>
      <div className="flex flex-col gap-1">
        <h2 className="font-semibold text-[17px]">{t('curation.suggest.title')}</h2>
        <p className="text-muted text-sm leading-relaxed">
          {t(edition ? 'curation.suggest.whatEdition' : 'curation.suggest.what')}
        </p>
      </div>
      <CorrectionFields book={book} edition={edition} onAuthorsChange={setAuthors} />
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold text-[13px]">{t('curation.suggest.comment')}</span>
        <textarea
          name="comment"
          rows={2}
          maxLength={500}
          placeholder={t('curation.suggest.commentHint')}
          className="w-full resize-y rounded-[14px] border border-line bg-transparent p-3 text-base text-ink leading-relaxed outline-none placeholder:text-muted focus:border-accent"
        />
      </label>
      {isReplacing && <p className="text-[13px] text-muted">{t('curation.suggest.replaces')}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          className={SMALL_MAIN_BUTTON}
          disabled={suggest.isPending || authors.length === 0}
        >
          {t('curation.suggest.send')}
        </button>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => onClose(false)}>
          {t('admin.cancel')}
        </button>
      </div>
      {suggest.isError && (
        <p role="alert" className={ALERT}>
          {t(`curation.problems.${problemOf(suggest.error)}`)}
        </p>
      )}
    </form>
  );
}

type Problem = 'nothing' | 'tooMany' | 'tooFast' | 'gone' | 'offline' | 'unexpected';

function problemOf(error: unknown): Problem {
  if (!(error instanceof ApiError)) {
    return 'offline';
  }

  switch (error.status) {
    case 422:
      return 'nothing';
    case 409:
      return 'tooMany';
    case 429:
      return 'tooFast';
    case 404:
      return 'gone';
    default:
      return 'unexpected';
  }
}
