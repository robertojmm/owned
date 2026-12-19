import { useTranslation } from 'react-i18next';

import { useSession } from '../auth/auth-client';
import { Icon } from '../components/icon';
import { forgetRejectedChanges } from '../device';
import type { DeviceChange } from '../device/device-database';
import { useIsOnline } from '../pwa/use-is-online';
import { useSyncStatus } from './use-sync-status';

const BOX =
  'mb-4 flex items-start gap-2.5 rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm leading-snug';
const LINK = 'shrink-0 cursor-pointer font-semibold underline underline-offset-4 hover:text-ink/80';
const REASONS = [
  'already-owned',
  'already-reading',
  'invalid',
  'not-owned',
  'not-read',
  'unknown-book',
] as const;

export function SyncNotice() {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const userId = session?.user.id ?? '';
  const isOnline = useIsOnline();
  const { unsent, rejected, hasFailed, isSignedOut, isSending, send } = useSyncStatus(userId);
  const count = unsent.length;
  const isStuck = isOnline && count > 0 && hasFailed;

  return (
    <>
      {(!isOnline || isStuck) && (
        <div role="status" className={BOX}>
          <Icon name="offline" className="mt-0.5 size-4 shrink-0 text-other" />
          <span className="flex-1">
            {[
              !isOnline && t('pwa.offline'),
              count > 0 && t('sync.unsent', { count }),
              isStuck && t(isSignedOut ? 'sync.signInAgain' : 'sync.retrying'),
            ]
              .filter(Boolean)
              .join(' ')}
          </span>
          {isStuck && !isSignedOut && (
            <button type="button" disabled={isSending} className={LINK} onClick={send}>
              {t('common.retry')}
            </button>
          )}
        </div>
      )}
      {rejected.length > 0 && (
        <div role="alert" className={BOX}>
          <Icon name="info" className="mt-0.5 size-4 shrink-0 text-other" />
          <span className="flex flex-1 flex-col gap-1">
            <span className="font-semibold">{t('sync.rejected', { count: rejected.length })}</span>
            {rejected.map(change => (
              <span key={change.id}>
                {nameOf(change, t)}: {t(`sync.reasons.${toReason(change.reason)}`)}
              </span>
            ))}
          </span>
          <button type="button" className={LINK} onClick={() => forgetRejectedChanges(userId)}>
            {t('sync.understood')}
          </button>
        </div>
      )}
    </>
  );
}

function nameOf(change: DeviceChange, t: ReturnType<typeof useTranslation>['t']): string {
  const isbn = 'isbn' in change && change.isbn;

  return change.book?.title ?? (isbn ? `ISBN ${isbn}` : t('books.book'));
}

function toReason(reason?: string): (typeof REASONS)[number] {
  return REASONS.find(known => known === reason) ?? 'invalid';
}
