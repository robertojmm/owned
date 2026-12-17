import { useTranslation } from 'react-i18next';

import { AccountMenu } from '../auth/account-menu';
import { LanguagePicker } from '../i18n/language-picker';

export function Welcome() {
  const { t } = useTranslation();

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16 text-center">
      <title>Owned?</title>

      <div className="absolute top-3 right-3 flex items-center gap-3">
        <AccountMenu />
        <LanguagePicker />
      </div>

      <main>
        <h1 className="font-display text-6xl tracking-tight sm:text-8xl">
          Owned<span className="text-accent">?</span>
        </h1>
        <p className="mt-4 text-ink/80 text-lg">{t('home.tagline')}</p>
      </main>

      <footer className="absolute right-4 bottom-3 text-ink/50 text-sm tabular-nums">
        v{__APP_VERSION__}
      </footer>
    </div>
  );
}
