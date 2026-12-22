import { useTranslation } from 'react-i18next';

import { AVATAR_STYLES } from '@owned/reading-domain';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { useChangeReaderProfile, useReaderProfile } from '../api';
import { newSeed } from '../new-seed';
import type { Avatar as AvatarValue } from '../types';
import { Avatar } from './avatar';

export function AvatarPicker({ userId, name }: { userId: string; name: string }) {
  const { t } = useTranslation();
  const profile = useReaderProfile(userId);
  const change = useChangeReaderProfile(userId);
  const current = profile.data;

  const choose = (avatar: AvatarValue) => current && change.mutate({ ...current, avatar });

  return (
    <div className="flex flex-col gap-2.5">
      <Avatar avatar={current?.avatar} name={name} className="size-24 text-4xl" />
      {current && (
        <fieldset aria-label={t('profile.avatar.label')} className="flex items-center gap-2">
          {AVATAR_STYLES.map(style => {
            const isChosen = current.avatar.style === style;

            return (
              <button
                key={style}
                type="button"
                aria-pressed={isChosen}
                aria-label={t('profile.avatar.style', {
                  style: t(`profile.avatar.styles.${style}`),
                })}
                disabled={change.isPending}
                onClick={() => !isChosen && choose({ ...current.avatar, style })}
                className={`rounded-full p-0.5 ring-2 ${isChosen ? 'ring-accent' : 'ring-transparent hover:ring-line'}`}
              >
                <Avatar avatar={{ ...current.avatar, style }} name={name} className="size-10" />
              </button>
            );
          })}
          <button
            type="button"
            disabled={change.isPending}
            onClick={() => choose({ ...current.avatar, seed: newSeed() })}
            className={`${SMALL_OTHER_BUTTON} ml-1 px-3.5`}
          >
            <Icon name="refresh" className="size-4" strokeWidth={2} />
            {t('profile.avatar.another')}
          </button>
        </fieldset>
      )}
      {change.isError && (
        <p role="alert" className="text-accent text-sm">
          {t('profile.changeFailed')}
        </p>
      )}
    </div>
  );
}
