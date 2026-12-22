import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { type ShareResult, shareLink } from '../../sharing/share-link';
import { useChangeReaderProfile, useReaderProfile } from '../api';
import { profilePath } from '../profile-path';

interface PublicProfilePanelProps {
  userId: string;
  username: string;
  name: string;
}

export function PublicProfilePanel({ userId, username, name }: PublicProfilePanelProps) {
  const { t } = useTranslation();
  const profile = useReaderProfile(userId);
  const change = useChangeReaderProfile(userId);
  const [isConfirming, setIsConfirming] = useState(false);
  const [result, setResult] = useState<ShareResult>();
  const current = profile.data;
  const path = profilePath(username);
  const link = `${window.location.origin}${path}`;

  if (!current) {
    return null;
  }

  const show = (isPublic: boolean) => {
    setIsConfirming(false);
    setResult(undefined);
    change.mutate({ ...current, isPublic });
  };

  const send = async () =>
    setResult(await shareLink(link, t('profile.public.shareTitle', { name })));

  return (
    <section
      aria-label={t('profile.public.panel')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <div className="flex items-start gap-3">
        <Icon name={current.isPublic ? 'eye' : 'user'} className="mt-0.5 size-5 text-accent" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="font-semibold">
            {t(current.isPublic ? 'profile.public.shown' : 'profile.public.hidden')}
          </p>
          <p className="text-muted text-sm leading-relaxed">
            {t(current.isPublic ? 'profile.public.shownHint' : 'profile.public.hiddenHint')}
          </p>
          {current.isPublic && (
            <input
              readOnly
              aria-label={t('profile.public.link')}
              value={link}
              onFocus={event => event.target.select()}
              className="mt-1 h-9 w-full min-w-0 rounded-[10px] border border-line bg-transparent px-2.5 font-mono text-[13px] text-ink outline-none focus:border-accent"
            />
          )}
        </div>
      </div>

      {isConfirming ? (
        <div role="alert" className="flex flex-col gap-3">
          <p className="text-sm">{t('profile.public.confirm')}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={SMALL_MAIN_BUTTON} onClick={() => show(true)}>
              {t('profile.public.show')}
            </button>
            <button
              type="button"
              className={SMALL_OTHER_BUTTON}
              onClick={() => setIsConfirming(false)}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {current.isPublic ? (
            <>
              <button type="button" className={SMALL_MAIN_BUTTON} onClick={send}>
                <Icon name="share" className="size-4" strokeWidth={2.2} />
                {t('profile.public.send')}
              </button>
              <Link to={path} className={SMALL_OTHER_BUTTON}>
                {t('profile.public.view')}
              </Link>
              <button
                type="button"
                disabled={change.isPending}
                className={SMALL_OTHER_BUTTON}
                onClick={() => show(false)}
              >
                {t('profile.public.hide')}
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={change.isPending}
              className={SMALL_MAIN_BUTTON}
              onClick={() => setIsConfirming(true)}
            >
              {t('profile.public.show')}
            </button>
          )}
        </div>
      )}

      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('profile.changeFailed')}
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
