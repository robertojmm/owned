import { useTranslation } from 'react-i18next';

import { NeedsInvitation } from '../invitations/components/needs-invitation';
import { AuthLayout } from './components/auth-layout';
import { useNextPath } from './next-path';

export default function SignUp() {
  const { t } = useTranslation();
  const nextPath = useNextPath();

  return (
    <AuthLayout
      title={t('invitations.onlyTitle')}
      subtitle={t('invitations.onlySubtitle')}
      nextPath={nextPath}
      error={null}
    >
      <NeedsInvitation reason={t('invitations.askForOne')} nextPath={nextPath} />
    </AuthLayout>
  );
}
