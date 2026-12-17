import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { AccountMenu } from '../../auth/account-menu';
import { LanguagePicker } from '../../i18n/language-picker';

export function PageLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3">
        <Link to="/" className="font-display text-2xl tracking-tight">
          Owned<span className="text-accent">?</span>
        </Link>
        <div className="flex items-center gap-2">
          <AccountMenu />
          <LanguagePicker />
        </div>
      </header>

      <main className="mt-6 flex-1">{children}</main>

      <footer className="mt-10 text-right text-ink/50 text-sm tabular-nums">
        v{__APP_VERSION__}
      </footer>
    </div>
  );
}
