import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { MAIN_BUTTON, OTHER_BUTTON } from '../components/button-styles';
import { Logo } from '../components/logo';
import { PageLayout } from '../components/page-layout';

export function Welcome() {
  const { t } = useTranslation();

  return (
    <PageLayout isCentered>
      <title>Owned?</title>
      <h1>
        <Logo className="text-6xl sm:text-8xl" />
      </h1>
      <p className="mt-4 text-center text-ink/80 text-lg">{t('home.tagline')}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/sign-up" className={MAIN_BUTTON}>
          {t('auth.signUp')}
        </Link>
        <Link to="/sign-in" className={OTHER_BUTTON}>
          {t('auth.signIn')}
        </Link>
      </div>
    </PageLayout>
  );
}
