import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ALERT, CARD, DANGER_BUTTON } from '../../admin/components/admin-styles';
import { timeAgo } from '../../admin/time-ago';
import { ApiError } from '../../api/client';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import { type Suggestion, useAnswerSuggestion } from '../api';
import { CorrectionFields, readBook, readEdition } from './correction-fields';

type Mode = 'idle' | 'edit' | 'reject';

interface ProposalCardProps {
  suggestion: Suggestion;
  onDone: (message: string) => void;
}

export function ProposalCard({ suggestion, onDone }: ProposalCardProps) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<Mode>('idle');
  const answer = useAnswerSuggestion();
  const book = suggestion.book?.current;
  const editions = suggestion.editions ?? [];
  const [authors, setAuthors] = useState(book?.authors ?? []);
  const shared = () => onDone(t('curation.review.shared', { title: suggestion.bookTitle }));
  const prefixOf = (isbn: string) => `${isbn}-`;

  const acceptEdited = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    answer.mutate(
      {
        kind: 'accept',
        id: suggestion.id,
        overrides: {
          book: readBook(form, authors),
          editions: editions.map(({ isbn }) => ({ isbn, ...readEdition(form, prefixOf(isbn)) })),
        },
      },
      { onSuccess: shared },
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
    <li className={`${CARD} border-accent/30`}>
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-1.5 font-semibold text-[12px] text-accent uppercase tracking-wide">
          <Icon name="share" className="size-3.5" />
          {t('curation.review.proposal')}
        </span>
        <span className="font-semibold text-[16px]">{suggestion.bookTitle}</span>
        {book && <span className="text-muted text-sm">{book.authors.join(', ')}</span>}
        <span className="text-[13px] text-muted">
          {[
            t('curation.review.proposedBy', { name: suggestion.username }),
            timeAgo(suggestion.createdAt, new Date(), i18n.resolvedLanguage),
          ].join(' · ')}
        </span>
      </div>

      {editions.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm">
          {editions.map(edition => (
            <li key={edition.isbn} className="flex flex-col">
              <span className="font-medium">
                {[edition.title, edition.subtitle].filter(Boolean).join(': ')}
              </span>
              <span className="text-[13px] text-muted">
                {[
                  `ISBN ${edition.isbn}`,
                  edition.publisher,
                  edition.publishedYear,
                  edition.language?.toUpperCase(),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted text-sm">{t('curation.review.noIsbn')}</p>
      )}

      {suggestion.comment && (
        <blockquote className="border-line border-l-2 pl-3 text-sm leading-relaxed">
          {suggestion.comment}
        </blockquote>
      )}

      {suggestion.duplicates && suggestion.duplicates.length > 0 && (
        <div className="flex flex-col gap-1.5 rounded-[14px] bg-raised p-3">
          <span className="font-semibold text-[13px]">{t('curation.review.duplicates')}</span>
          <ul className="flex flex-col gap-1 text-sm">
            {suggestion.duplicates.map(duplicate => (
              <li key={duplicate.bookId}>
                <Link
                  to={`/books/by-id/${duplicate.bookId}`}
                  className="font-medium text-accent hover:underline"
                >
                  {duplicate.title}
                </Link>
                <span className="text-muted"> · {duplicate.authors.join(', ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {mode === 'idle' && (
        <div className="flex flex-wrap gap-2 border-line border-t pt-3">
          <button
            type="button"
            className={SMALL_MAIN_BUTTON}
            disabled={answer.isPending}
            onClick={() =>
              answer.mutate({ kind: 'accept', id: suggestion.id }, { onSuccess: shared })
            }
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

      {mode === 'edit' && book && (
        <form className="flex flex-col gap-4 border-line border-t pt-3" onSubmit={acceptEdited}>
          <p className="text-muted text-sm leading-relaxed">{t('curation.review.editShare')}</p>
          <CorrectionFields
            book={book}
            bookTitle={editions.length > 0 ? t('curation.theBook') : undefined}
            onAuthorsChange={setAuthors}
          />
          {editions.map(edition => (
            <CorrectionFields
              key={edition.isbn}
              edition={edition}
              editionTitle={`ISBN ${edition.isbn}`}
              prefix={prefixOf(edition.isbn)}
              onAuthorsChange={setAuthors}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className={SMALL_MAIN_BUTTON}
              disabled={answer.isPending || authors.length === 0}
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
            !(answer.error instanceof ApiError)
              ? 'curation.problems.offline'
              : answer.error.status === 409
                ? 'curation.problems.nowCommon'
                : answer.error.status === 404
                  ? 'curation.problems.answered'
                  : answer.error.status === 422
                    ? 'curation.problems.invalid'
                    : 'curation.problems.unexpected',
          )}
        </p>
      )}
    </li>
  );
}
