import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { nameOf, useSession } from '../../auth/auth-client';
import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { useChangeWishListShare, useWishListShare } from '../api';
import { linkOf, type ShareResult, shareLink } from '../share-link';

type Confirming = 'renew' | 'stop';

export function ShareWishList({ userId, hasWishes }: { userId: string; hasWishes: boolean }) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const share = useWishListShare(userId);
  const change = useChangeWishListShare(userId);
  const [result, setResult] = useState<ShareResult>();
  const [confirming, setConfirming] = useState<Confirming>();
  const title = t('sharing.title', { name: nameOf(session?.user) });
  const token = share.data?.token;
  const link = token && linkOf(token);

  const send = async (url: string) => setResult(await shareLink(url, title));

  const start = () => {
    setResult(undefined);
    change.mutate('share', { onSuccess: ({ token }) => token && send(linkOf(token)) });
  };

  const confirm = (action: Confirming) => {
    setConfirming(undefined);
    setResult(undefined);
    change.mutate(action === 'renew' ? 'share' : 'stop');
  };

  if (share.isPending || (!hasWishes && !token)) {
    return null;
  }

  if (share.isError) {
    return (
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-line bg-surface p-4">
        <p className="text-muted text-sm">{t('sharing.unavailable')}</p>
        <button type="button" className={SMALL_OTHER_BUTTON} onClick={() => share.refetch()}>
          {t('common.retry')}
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label={t('sharing.panel')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <div className="flex items-start gap-3">
        <Icon name={link ? 'link' : 'share'} className="mt-0.5 size-5 text-accent" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-semibold">{t(link ? 'sharing.shared' : 'sharing.notShared')}</p>
          <p className="text-muted text-sm leading-relaxed">
            {t(link ? 'sharing.sharedHint' : 'sharing.notSharedHint')}
          </p>
          {link && (
            <input
              readOnly
              aria-label={t('sharing.link')}
              value={link}
              onFocus={event => event.target.select()}
              className="mt-1 h-9 w-full min-w-0 rounded-[10px] border border-line bg-transparent px-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent"
            />
          )}
        </div>
      </div>

      {confirming ? (
        <div role="alert" className="flex flex-col gap-3">
          <p className="text-sm">{t(`sharing.confirm.${confirming}`)}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={SMALL_MAIN_BUTTON} onClick={() => confirm(confirming)}>
              {t(`sharing.${confirming}`)}
            </button>
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              onClick={() => setConfirming(undefined)}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {link ? (
            <>
              <button type="button" className={SMALL_MAIN_BUTTON} onClick={() => send(link)}>
                <Icon name="share" className="size-4" strokeWidth={2.2} />
                {t('sharing.send')}
              </button>
              <button
                type="button"
                disabled={change.isPending}
                className={SMALL_OTHER_BUTTON}
                onClick={() => setConfirming('renew')}
              >
                {t('sharing.renew')}
              </button>
              <button
                type="button"
                disabled={change.isPending}
                className={SMALL_OTHER_BUTTON}
                onClick={() => setConfirming('stop')}
              >
                {t('sharing.stop')}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={change.isPending}
              className={SMALL_MAIN_BUTTON}
              onClick={start}
            >
              <Icon name="share" className="size-4" strokeWidth={2.2} />
              {t('sharing.start')}
            </button>
          )}
        </div>
      )}

      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('sharing.changeFailed')}
        </p>
      )}
      {result && result !== 'shared' && result !== 'cancelled' && (
        <p role="status" className="text-sm">
          {t(`sharing.results.${result}`)}
        </p>
      )}
    </section>
  );
}
