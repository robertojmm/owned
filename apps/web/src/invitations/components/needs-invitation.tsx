import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { withNextPath } from '../../auth/next-path';
import { MAIN_BUTTON, OTHER_BUTTON } from '../../components/button-styles';
import { Icon } from '../../components/icon';
import { StartDemoButton } from '../../demo/components/start-demo-button';

export function NeedsInvitation({ reason, nextPath }: { reason: string; nextPath: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <p className="flex gap-2.5 rounded-[14px] border border-other/35 bg-other/8 px-4 py-3 text-sm leading-snug">
        <Icon name="info" className="mt-0.5 size-4 shrink-0 text-other" />
        {reason}
      </p>
      <p className="text-[15px] text-muted leading-relaxed">{t('invitations.tryDemo')}</p>
      <StartDemoButton className={MAIN_BUTTON} />
      <Link to={withNextPath('/sign-in', nextPath)} className={OTHER_BUTTON}>
        {t('invitations.haveAccount')}
      </Link>
    </div>
  );
}
