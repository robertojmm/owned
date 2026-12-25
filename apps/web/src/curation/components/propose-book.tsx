import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ApiError } from '../../api/client';
import { isDemo, useSession } from '../../auth/auth-client';
import type { Book } from '../../books/types';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { useMySuggestions, useProposeBook, useSharing, useWithdrawSuggestion } from '../api';

const BOX = 'flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4';
const ALERT = 'rounded-[14px] border border-wanted/35 bg-wanted/8 px-4 py-3 text-sm leading-snug';
const POINTS = ['anyone', 'notYours', 'stays'] as const;

export function ProposeBook({ book }: { book: Book }) {
  const { data: session } = useSession();

  if (!book.isManual || !book.isEditable || book.isCommon || !session || isDemo(session.user)) {
    return null;
  }

  return <Proposal book={book} />;
}

function Proposal({ book }: { book: Book }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const propose = useProposeBook();
  const isSent = propose.isSuccess;
  const sharing = useSharing(book.id);
  const pending = (useMySuggestions(book.id).data ?? []).find(({ kind }) => kind === 'share');
  const withdraw = useWithdrawSuggestion();
  const common = sharing.data?.alreadyCommon[0];

  if (pending) {
    return (
      <section className={BOX} aria-label={t('curation.propose.pending')}>
        <h2 className="flex items-center gap-2 font-semibold text-[15px]">
          <Icon name="clock" className="size-[18px] text-muted" />
          {t('curation.propose.pending')}
        </h2>
        {isSent && (
          <p role="status" className="text-owned text-sm">
            {t('curation.propose.sent')}
          </p>
        )}
        {pending.comment && (
          <p className="text-muted text-sm leading-relaxed">«{pending.comment}»</p>
        )}
        <button
          type="button"
          className={`${SMALL_OTHER_BUTTON} h-9 self-start px-4`}
          disabled={withdraw.isPending}
          onClick={() => withdraw.mutate(pending.id)}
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

  if (common) {
    return (
      <p className="text-muted text-sm leading-relaxed">
        {t('curation.propose.alreadyCommon')}{' '}
        <Link to={`/books/by-id/${common.bookId}`} className="font-medium text-accent">
          {common.bookTitle}
        </Link>
      </p>
    );
  }

  if (!sharing.data) {
    return null;
  }

  return isOpen ? (
    <ProposalForm bookId={book.id} propose={propose} onClose={() => setIsOpen(false)} />
  ) : (
    <button
      type="button"
      className="inline-flex cursor-pointer items-center gap-2 self-start font-medium text-accent text-sm"
      onClick={() => setIsOpen(true)}
    >
      <Icon name="share" className="size-4" />
      {t('curation.propose.open')}
    </button>
  );
}

function ProposalForm({
  bookId,
  propose,
  onClose,
}: {
  bookId: string;
  propose: ReturnType<typeof useProposeBook>;
  onClose: () => void;
}) {
  const { t } = useTranslation();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const comment = String(new FormData(event.currentTarget).get('comment') ?? '').trim();

    propose.mutate({ bookId, ...(comment && { comment }) });
  };

  return (
    <form className={BOX} onSubmit={submit}>
      <h2 className="font-semibold text-[17px]">{t('curation.propose.title')}</h2>
      <p className="text-muted text-sm leading-relaxed">{t('curation.propose.what')}</p>
      <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-relaxed">
        {POINTS.map(point => (
          <li key={point}>{t(`curation.propose.points.${point}`)}</li>
        ))}
      </ul>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold text-[13px]">{t('curation.suggest.comment')}</span>
        <textarea
          name="comment"
          rows={2}
          maxLength={500}
          placeholder={t('curation.propose.commentHint')}
          className="w-full resize-y rounded-[14px] border border-line bg-transparent p-3 text-base text-ink leading-relaxed outline-none placeholder:text-muted focus:border-accent"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className={SMALL_MAIN_BUTTON} disabled={propose.isPending}>
          {t('curation.propose.send')}
        </button>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={onClose}>
          {t('admin.cancel')}
        </button>
      </div>
      {propose.isError && (
        <p role="alert" className={ALERT}>
          {t(
            !(propose.error instanceof ApiError)
              ? 'curation.problems.offline'
              : propose.error.status === 409
                ? 'curation.problems.tooManyOrCommon'
                : propose.error.status === 429
                  ? 'curation.problems.tooFast'
                  : 'curation.problems.unexpected',
          )}
        </p>
      )}
    </form>
  );
}
