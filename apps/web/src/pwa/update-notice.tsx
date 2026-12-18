import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SMALL_MAIN_BUTTON } from '../components/button-styles';
import { Icon } from '../components/icon';
import { useRegisterSW } from 'virtual:pwa-register/react';

export function UpdateNotice() {
  const { t } = useTranslation();
  const [registration, setRegistration] = useState<ServiceWorkerRegistration>();
  const {
    needRefresh: [isUpdateReady, setIsUpdateReady],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: (_, registered) => setRegistration(registered) });

  useEffect(() => {
    const lookForUpdate = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        registration?.update().catch(() => undefined);
      }
    };

    document.addEventListener('visibilitychange', lookForUpdate);

    return () => document.removeEventListener('visibilitychange', lookForUpdate);
  }, [registration]);

  if (!isUpdateReady) {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-32 z-40 mx-auto flex max-w-md items-center gap-2 rounded-[20px] border border-line bg-raised py-2 pr-2 pl-4 shadow-xl lg:right-6 lg:bottom-6 lg:left-auto"
    >
      <span className="flex-1 text-sm">{t('pwa.updateReady')}</span>
      <button type="button" className={SMALL_MAIN_BUTTON} onClick={() => updateServiceWorker()}>
        {t('pwa.update')}
      </button>
      <button
        type="button"
        aria-label={t('common.close')}
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:text-ink"
        onClick={() => setIsUpdateReady(false)}
      >
        <Icon name="close" />
      </button>
    </div>
  );
}
