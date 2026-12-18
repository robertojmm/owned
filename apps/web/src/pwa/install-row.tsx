import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Icon } from '../components/icon';
import { isAppleMobile, useInstall } from './install';

export function InstallRow({ className }: { className: string }) {
  const { t } = useTranslation();
  const { isInstalled, install } = useInstall();
  const [isHelpShown, setIsHelpShown] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <div>
      <button
        type="button"
        aria-expanded={install ? undefined : isHelpShown}
        className={`${className} cursor-pointer hover:bg-ink/5`}
        onClick={install ?? (() => setIsHelpShown(!isHelpShown))}
      >
        <Icon name="download" />
        <span className="flex-1">{t('more.install')}</span>
        <Icon name="chevron" className="size-[18px] text-muted" />
      </button>
      {isHelpShown && !install && (
        <p role="status" className="px-4 pb-4 pl-[50px] text-muted text-sm leading-relaxed">
          {t(isAppleMobile() ? 'pwa.installOnApple' : 'pwa.installFromMenu')}
        </p>
      )}
    </div>
  );
}
