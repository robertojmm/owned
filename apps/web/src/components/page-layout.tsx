import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { MenuContent } from '../menu/menu-content';
import { MenuDrawer } from '../menu/menu-drawer';
import { Logo } from './logo';

interface PageLayoutProps {
  isCentered?: boolean;
  children: ReactNode;
}

export function PageLayout({ isCentered = false, children }: PageLayoutProps) {
  return (
    <div className="min-h-dvh lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-8 overflow-y-auto border-ink/10 border-r bg-surface-deep/60 px-3 py-6 lg:flex">
        <Link to="/" className="px-4">
          <Logo className="text-3xl" />
        </Link>
        <MenuContent />
      </aside>

      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pb-10">
        <header className="flex items-center gap-2 py-3 lg:hidden">
          <MenuDrawer />
          <Link to="/">
            <Logo className="text-2xl" />
          </Link>
        </header>
        <main
          className={`mt-6 flex-1 lg:mt-10 ${isCentered ? 'flex flex-col items-center justify-center' : ''}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
