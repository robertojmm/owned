import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_MAIN_BUTTON, SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import type { Format } from '../types';

const LOOKS: Record<Format, string> = {
  paper: 'border-owned bg-owned/15 text-ink',
  ebook: 'border-ebook bg-ebook/15 text-ink',
};

interface FormatPickerProps {
  formats: readonly Format[];
  isBusy: boolean;
  onChange: (formats: Format[]) => void;
  onRemove: () => void;
}

export function FormatPicker({ formats, isBusy, onChange, onRemove }: FormatPickerProps) {
  const { t } = useTranslation();
  const [leftOut, setLeftOut] = useState<Format>();
  const hint = formats.length > 1 ? 'both' : formats[0];

  const toggle = (format: Format) => {
    const next = formats.includes(format)
      ? formats.filter(other => other !== format)
      : [...formats, format];

    if (next.length === 0) {
      setLeftOut(format);
    } else {
      onChange(next);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="font-semibold text-[13px] text-muted">{t('collection.formats.title')}</span>
      <fieldset aria-label={t('collection.formats.title')} className="grid grid-cols-2 gap-2">
        {(['paper', 'ebook'] as const).map(format => {
          const isOn = formats.includes(format);

          return (
            <button
              key={format}
              type="button"
              aria-pressed={isOn}
              disabled={isBusy}
              className={`inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[14px] border-[1.5px] font-semibold text-[15px] disabled:cursor-default disabled:opacity-60 ${
                isOn ? LOOKS[format] : 'border-line text-muted hover:bg-ink/5'
              }`}
              onClick={() => toggle(format)}
            >
              <Icon name={format} className="size-[19px]" strokeWidth={2} />
              {t(`collection.formats.${format}`)}
            </button>
          );
        })}
      </fieldset>
      {hint && (
        <span className="text-muted text-xs leading-snug">
          {t(`collection.formats.hints.${hint}`)}
        </span>
      )}
      {leftOut && (
        <RemoveConfirmation
          kept={leftOut}
          onKeep={() => setLeftOut(undefined)}
          onRemove={() => {
            setLeftOut(undefined);
            onRemove();
          }}
        />
      )}
    </div>
  );
}

interface RemoveConfirmationProps {
  kept: Format;
  onKeep: () => void;
  onRemove: () => void;
}

function RemoveConfirmation({ kept, onKeep, onRemove }: RemoveConfirmationProps) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;

    element?.showModal();

    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="remove-title"
      className="m-auto w-[min(100%-40px,420px)] rounded-3xl border border-line bg-surface p-5 text-ink shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop:bg-black/70"
      onCancel={onKeep}
    >
      <div className="flex flex-col gap-3.5">
        <h2 id="remove-title" className="font-display font-semibold text-[22px] leading-tight">
          {t('collection.formats.removeTitle')}
        </h2>
        <p className="text-[#d8d3c9] text-sm leading-normal">
          {t('collection.formats.removeText')}
        </p>
        <div className="mt-1 flex flex-col gap-2">
          <button type="button" className={SMALL_MAIN_BUTTON} onClick={onRemove}>
            {t('collection.disown')}
          </button>
          <button type="button" className={SMALL_OTHER_BUTTON} onClick={onKeep}>
            {t(`collection.formats.keepIn.${kept}`)}
          </button>
        </div>
      </div>
    </dialog>
  );
}
