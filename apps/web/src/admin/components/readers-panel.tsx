import { type FormEvent, useDeferredValue, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { TextField } from '../../components/text-field';
import { Avatar } from '../../profile/components/avatar';
import {
  type AdminReader,
  adminProblemOf,
  type ReaderAction,
  useReaderAction,
  useReaders,
} from '../api';
import { timeAgo } from '../time-ago';
import { ALERT, BADGE, CARD, DANGER_BUTTON } from './admin-styles';
import { Pager } from './pager';

export function ReadersPanel() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search.trim());
  const readers = useReaders(deferredSearch, page);

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('admin.readers.search')}
        type="search"
        value={search}
        required={false}
        autoComplete="off"
        placeholder={t('admin.readers.searchPlaceholder')}
        onChange={event => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      {readers.isError && <p className="text-muted">{t('admin.loadFailed')}</p>}
      {readers.data && (
        <>
          <p className="text-muted text-sm">
            {t('admin.readers.count', { count: readers.data.total })}
          </p>
          <ul className="flex flex-col gap-3">
            {readers.data.items.map(reader => (
              <ReaderCard key={reader.userId} reader={reader} />
            ))}
          </ul>
          <Pager {...readers.data} onChange={setPage} />
        </>
      )}
    </div>
  );
}

type Mode = 'closed' | 'menu' | 'ban' | 'remove';

function ReaderCard({ reader }: { reader: AdminReader }) {
  const { t, i18n } = useTranslation();
  const [mode, setMode] = useState<Mode>('closed');
  const [done, setDone] = useState<string>();
  const action = useReaderAction();
  const language = i18n.resolvedLanguage;

  const run = (readerAction: ReaderAction, message: string) => {
    setDone(undefined);
    action.mutate(readerAction, {
      onSuccess: () => {
        setMode('closed');
        setDone(message);
      },
    });
  };

  const onBan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get('reason') ?? '').trim();
    run({ kind: 'ban', userId: reader.userId, reason }, t('admin.readers.banned'));
  };

  const onRemove = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(
      {
        kind: 'remove',
        userId: reader.userId,
        username: String(form.get('username') ?? ''),
        reason: String(form.get('reason') ?? '').trim(),
      },
      t('admin.readers.removed'),
    );
  };

  return (
    <li className={`${CARD} ${reader.isBanned ? 'border-wanted/40' : ''}`}>
      <div className="flex items-start gap-3">
        <Avatar name={reader.username} className="size-11 text-lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="truncate font-semibold text-[16px]">{reader.username}</span>
            {reader.isAdmin && (
              <span className={`${BADGE} border-accent/40 text-accent`}>
                {t('admin.readers.admin')}
              </span>
            )}
            {reader.isReviewer && (
              <span className={`${BADGE} border-accent/40 text-accent`}>
                {t('admin.readers.reviewer')}
              </span>
            )}
            {reader.isBanned && (
              <span className={`${BADGE} border-wanted/40 text-wanted`}>
                {t('admin.readers.isBanned')}
              </span>
            )}
            {reader.isPublic && (
              <span className={`${BADGE} border-owned/40 text-owned`}>
                {t('admin.readers.public')}
              </span>
            )}
          </div>
          <span className="text-muted text-[13px]">
            {[
              t('admin.readers.joined', {
                date: new Date(reader.createdAt).toLocaleDateString(language, {
                  dateStyle: 'medium',
                }),
              }),
              reader.lastActiveAt
                ? t('admin.readers.active', {
                    when: timeAgo(reader.lastActiveAt, new Date(), language),
                  })
                : t('admin.readers.neverActive'),
            ].join(' · ')}
          </span>
          <span className="text-[13px]">
            {[
              t('admin.readers.owned', { count: reader.ownedCount }),
              t('admin.readers.read', { count: reader.readCount }),
              t('admin.readers.reviews', { count: reader.reviewCount }),
            ].join(' · ')}
          </span>
          {reader.isBanned && reader.banReason && (
            <span className="text-[13px] text-wanted">
              {t('admin.readers.reason', { reason: reader.banReason })}
            </span>
          )}
        </div>
        {!reader.isAdmin && (
          <button
            type="button"
            aria-expanded={mode !== 'closed'}
            aria-label={t('admin.readers.manage', { name: reader.username })}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-ink/10 hover:text-ink"
            onClick={() => {
              setMode(mode === 'closed' ? 'menu' : 'closed');
              action.reset();
            }}
          >
            <Icon name={mode === 'closed' ? 'menu' : 'close'} className="size-5" />
          </button>
        )}
      </div>

      {done && mode === 'closed' && (
        <p role="status" className="text-owned text-sm">
          {done}
        </p>
      )}

      {mode === 'menu' && (
        <div className="flex flex-wrap gap-2 border-line border-t pt-3">
          {reader.isBanned ? (
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              disabled={action.isPending}
              onClick={() =>
                run({ kind: 'unban', userId: reader.userId }, t('admin.readers.unbanned'))
              }
            >
              {t('admin.readers.unban')}
            </button>
          ) : (
            <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('ban')}>
              {t('admin.readers.ban')}
            </button>
          )}
          <button
            type="button"
            className={SMALL_OTHER_BUTTON}
            disabled={action.isPending}
            onClick={() =>
              run({ kind: 'close-sessions', userId: reader.userId }, t('admin.readers.signedOut'))
            }
          >
            {t('admin.readers.signOut')}
          </button>
          <button
            type="button"
            className={SMALL_OTHER_BUTTON}
            disabled={action.isPending}
            onClick={() =>
              reader.isReviewer
                ? run(
                    { kind: 'unmake-reviewer', userId: reader.userId },
                    t('admin.readers.reviewerRemoved'),
                  )
                : run(
                    { kind: 'make-reviewer', userId: reader.userId },
                    t('admin.readers.reviewerMade'),
                  )
            }
          >
            {t(reader.isReviewer ? 'admin.readers.unmakeReviewer' : 'admin.readers.makeReviewer')}
          </button>
          <button
            type="button"
            className={`${SMALL_OTHER_BUTTON} border-wanted/50 text-wanted`}
            onClick={() => setMode('remove')}
          >
            {t('admin.readers.remove')}
          </button>
        </div>
      )}

      {mode === 'ban' && (
        <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={onBan}>
          <p className="text-muted text-sm leading-relaxed">{t('admin.readers.banWhat')}</p>
          <TextField label={t('admin.reason')} name="reason" maxLength={500} required={false} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={DANGER_BUTTON} disabled={action.isPending}>
              {t('admin.readers.banConfirm')}
            </button>
            <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('menu')}>
              {t('admin.cancel')}
            </button>
          </div>
        </form>
      )}

      {mode === 'remove' && (
        <form className="flex flex-col gap-3 border-line border-t pt-3" onSubmit={onRemove}>
          <p className={ALERT}>{t('admin.readers.removeWarning', { name: reader.username })}</p>
          <TextField
            label={t('admin.readers.typeName', { name: reader.username })}
            name="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <TextField label={t('admin.reason')} name="reason" maxLength={500} required={false} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={DANGER_BUTTON} disabled={action.isPending}>
              {t('admin.readers.removeConfirm')}
            </button>
            <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => setMode('menu')}>
              {t('admin.cancel')}
            </button>
          </div>
        </form>
      )}

      {action.isError && mode !== 'closed' && (
        <p role="alert" className={ALERT}>
          {action.variables?.kind === 'make-reviewer' && adminProblemOf(action.error) === 'mismatch'
            ? t('admin.readers.demoNotReviewer')
            : t(`admin.problems.${adminProblemOf(action.error)}`)}
        </p>
      )}
    </li>
  );
}
