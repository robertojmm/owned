import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { saveFile } from '../api';

type Copying = 'copied' | 'failed';

export function RecoveryCodePanel({ code, username }: { code: string; username: string }) {
  const { t, i18n } = useTranslation();
  const [copying, setCopying] = useState<Copying>();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopying('copied');
    } catch {
      setCopying('failed');
    }
  };

  const download = () => {
    const text = t('account.recoveryFile', {
      username,
      code,
      date: new Date().toLocaleDateString(i18n.resolvedLanguage, { dateStyle: 'long' }),
    });

    saveFile(
      new Blob([`${text}\n`], { type: 'text/plain;charset=utf-8' }),
      `owned-${username.toLowerCase()}-recovery-code.txt`,
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-accent/40 bg-accent/8 p-4">
      <p className="text-muted text-sm leading-relaxed">{t('account.codeShownOnce')}</p>
      <output
        aria-label={t('account.recoveryCode')}
        className="select-all break-all text-center font-mono font-semibold text-[22px] tracking-[0.12em] sm:text-[26px]"
      >
        {code}
      </output>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`flex-1 ${SMALL_OTHER_BUTTON}`} onClick={copy}>
          <Icon name={copying === 'copied' ? 'check' : 'paste'} className="size-[18px]" />
          {t(copying === 'copied' ? 'account.copied' : 'account.copy')}
        </button>
        <button type="button" className={`flex-1 ${SMALL_OTHER_BUTTON}`} onClick={download}>
          <Icon name="download" className="size-[18px]" />
          {t('account.downloadCode')}
        </button>
      </div>
      {copying === 'failed' && (
        <p role="alert" className="text-sm text-wanted">
          {t('account.copyFailed')}
        </p>
      )}
    </div>
  );
}
