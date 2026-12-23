import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../../components/icon';
import { playSound } from '../play-sound';
import {
  readSoundSetting,
  SOUND_SETTINGS,
  type SoundSetting,
  saveSoundSetting,
} from '../sound-setting';

const PREVIEW = { scanner: 'owned', all: 'shelved', none: undefined } as const;

export function SoundSection() {
  const { t } = useTranslation();
  const [setting, setSetting] = useState(readSoundSetting);

  const choose = (chosen: SoundSetting) => {
    setSetting(chosen);
    saveSoundSetting(chosen);

    const preview = PREVIEW[chosen];
    if (preview) {
      playSound(preview, { isForced: true });
    }
  };

  return (
    <section
      aria-label={t('sounds.title')}
      className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-4"
    >
      <h2 className="flex items-center gap-2.5 font-semibold text-[17px]">
        <Icon name="speaker" />
        {t('sounds.title')}
      </h2>
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{t('sounds.title')}</legend>
        {SOUND_SETTINGS.map(option => (
          <label
            key={option}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-[14px] border px-3.5 py-3 ${
              setting === option ? 'border-accent bg-accent/8' : 'border-line'
            }`}
          >
            <input
              type="radio"
              name="sounds"
              value={option}
              checked={setting === option}
              onChange={() => choose(option)}
              className="mt-1 size-4 accent-accent"
            />
            <span className="flex flex-col">
              <span className="font-semibold text-[15px]">
                {t(`sounds.options.${option}.label`)}
              </span>
              <span className="text-[13px] text-muted">{t(`sounds.options.${option}.hint`)}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className="text-[13px] text-muted">{t('sounds.hint')}</p>
    </section>
  );
}
