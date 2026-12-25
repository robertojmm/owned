import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ALERT, CARD, DANGER_BUTTON } from '../../admin/components/admin-styles';
import { Pager } from '../../admin/components/pager';
import { timeAgo } from '../../admin/time-ago';
import { ApiError } from '../../api/client';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import { type Suggestion, useAnswerSuggestion, useSuggestionsToReview } from '../api';
import { ChangeList, changesOf } from './change-list';
import { CorrectionFields, readBook, readEdition } from './correction-fields';
import { ProposalCard } from './proposal-card';

export function SuggestionsPanel() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [done, setDone] = useState<string>();
  const suggestions = useSuggestionsToReview(page);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted text-sm leading-relaxed">{t('curation.review.what')}</p>
      {done && (
        <p role="status" className="text-owned text-sm">
          {done}
        </p>
      )}
      {suggestions.isError && <p className="text-muted">{t('admin.loadFailed')}</p>}
      {suggestions.data && suggestions.data.total === 0 && (
        <p className="text-muted">{t('curation.review.none')}</p>
      )}
      {suggestions.data && suggestions.data.total > 0 && (
        <>
          <p className="text-muted text-sm">
            {t('curation.review.count', { count: suggestions.data.total })}
          </p>
          <ul className="flex flex-col gap-3">
            {suggestions.data.items.map(suggestion =>
              suggestion.kind === 'share' ? (
                <ProposalCard key={suggestion.id} suggestion={suggestion} onDone={setDone} />
              ) : (
                <SuggestionCard key={suggestion.id} suggestion={suggestion} onDone={setDone} />
              ),
            )}
          </ul>
          <Pager {...suggestions.data} onChange={setPage} />
        </>
      )}
    </div>
  );
}

type Mode = 'idle' | 'edit' | 'reject';

function SuggestionCard({
  suggestion,
  onDone,
}: {
  suggestion: Suggestion;
  onDone: (message: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<Mode>('idle');
  const answer = useAnswerSuggestion();
  const proposedBook = suggestion.book && {
    ...suggestion.book.current,
    ...suggestion.book.proposed,
  };
  const proposedEdition = suggestion.edition && {
    ...suggestion.edition.current,
    ...suggestion.edition.proposed,
  };
  const [authors, setAuthors] = useState(proposedBook?.authors ?? []);
  const bookPath = suggestion.isbn
    ? `/books/${suggestion.isbn}`
    : `/books/by-id/${suggestion.bookId}`;

  const accept = () =>
    answer.mutate(
      { kind: 'accept', id: suggestion.id },
      { onSuccess: () => onDone(t('curation.review.accepted', { title: suggestion.bookTitle })) },
    );

  const acceptEdited = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    answer.mutate(
      {
        kind: 'accept',
        id: suggestion.id,
        overrides: {
          book: proposedBook && readBook(form, authors),
          edition: proposedEdition && readEdition(form),
        },
      },
      { onSuccess: () => onDone(t('curation.review.accepted', { title: suggestion.bookTitle })) },
    );
  };

  const reject = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();

    answer.mutate(
      { kind: 'reject', id: suggestion.id, reason },
      { onSuccess: () => onDone(t('curation.review.rejected', { title: suggestion.bookTitle })) },
    );
  };

  return (
    <li className={CARD}>
      <div className="flex flex-col gap-0.5">
        <Link to={bookPath} className="font-semibold text-[16px] hover:underline">
          {suggestion.bookTitle}
        </Link>
        <span className="text-[13px] text-muted">
          {[
            suggestion.isbn && `ISBN ${suggestion.isbn}`,
            t('curation.review.by', { name: suggestion.username }),
            timeAgo(suggestion.createdAt, new Date(), i18n.resolvedLanguage),
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      </div>

      {suggestion.isStale && (
        <p className={`${ALERT} flex gap-2`}>
          <Icon name="info" className="size-[18px] shrink-0" />
          {t('curation.review.stale')}
        </p>
      )}

      <ChangeList
        changes={changesOf(suggestion.book, suggestion.edition)}
        hasParts={Boolean(suggestion.book && suggestion.edition)}
      />

      {suggestion.comment && (
        <blockquote className="border-line border-l-2 pl-3 text-sm leading-relaxed">
          {suggestion.comment}
        </blockquote>
      )}

      {mode === 'idle' && (
        <div className="flex flex-wrap gap-2 border-line border-t pt-3">
          <button
            type="button"
            className={SMALL_MAIN_BUTTON}
            disabled={answer.isPending}
            onClick={accept}
          >
            {t('curation.review.accept')}
          </button>
          <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('edit')}>
            {t('curation.review.edit')}
          </button>
          <button
            type="button"
            className={`${SMALL_OTHER_BUTTON} border-wanted/50 text-wanted`}
            onClick={() => setMode('reject')}
          >
            {t('curation.review.reject')}
          </button>
        </div>
      )}

      {mode === 'edit' && (
        <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={acceptEdited}>
          <p className="text-muted text-sm leading-relaxed">{t('curation.review.editWhat')}</p>
          <CorrectionFields
            book={proposedBook}
            edition={proposedEdition}
            onAuthorsChange={setAuthors}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={SMALL_MAIN_BUTTON}
              disabled={answer.isPending || (proposedBook && authors.length === 0)}
            >
              {t('curation.review.acceptEdited')}
            </button>
            <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('idle')}>
              {t('admin.cancel')}
            </button>
          </div>
        </form>
      )}

      {mode === 'reject' && (
        <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={reject}>
          <TextField
            label={t('curation.review.reason')}
            hint={t('curation.review.reasonHint')}
            name="reason"
            maxLength={500}
            required={false}
          />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={DANGER_BUTTON} disabled={answer.isPending}>
              {t('curation.review.rejectConfirm')}
            </button>
            <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('idle')}>
              {t('admin.cancel')}
            </button>
          </div>
        </form>
      )}

      {answer.isError && (
        <p role="alert" className={ALERT}>
          {t(
            answer.error instanceof ApiError
              ? answer.error.status === 404
                ? 'curation.problems.answered'
                : answer.error.status === 422
                  ? 'curation.problems.invalid'
                  : 'curation.problems.unexpected'
              : 'curation.problems.offline',
          )}
        </p>
      )}
    </li>
  );
}
