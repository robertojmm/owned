import { useTranslation } from 'react-i18next';

import { Icon } from '../components/icon';
import { useIsOnline } from './use-is-online';

export function OfflineNotice({ isSignedIn }: { isSignedIn: boolean }) {
  const { t } = useTranslation();

  if (useIsOnline()) {
    return null;
  }

  return (
    <p
      role="status"
      className="mb-4 flex items-start gap-2.5 rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm leading-snug"
    >
      <Icon name="offline" className="mt-0.5 size-4 shrink-0 text-other" />
      {t(isSignedIn ? 'pwa.offline' : 'pwa.offlineSignedOut')}
    </p>
  );
}
