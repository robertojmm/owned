import type { ReactNode } from 'react';

import { DemoBanner } from '../demo/components/demo-banner';
import { DesktopBar } from '../navigation/desktop-bar';
import { SideBar } from '../navigation/side-bar';
import { TabBar } from '../navigation/tab-bar';
import { OfflineNotice } from '../pwa/offline-notice';
import { SyncNotice } from '../sync/sync-notice';

interface PageLayoutProps {
  hasNavigation?: boolean;
  isWide?: boolean;
  hasTabBar?: boolean;
  hasDesktopBar?: boolean;
  children: ReactNode;
}

export function PageLayout({
  hasNavigation = true,
  isWide = false,
  hasTabBar = true,
  hasDesktopBar = false,
  children,
}: PageLayoutProps) {
  if (!hasNavigation) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-5 pb-8">
        <OfflineNotice />
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-dvh lg:pl-64">
      <SideBar />
      <main
        className={`mx-auto flex w-full flex-col px-5 pt-5 lg:px-10 lg:pt-8 lg:pb-12 ${
          isWide ? 'max-w-6xl' : 'max-w-2xl'
        } ${hasTabBar ? 'pb-32' : 'pb-8'}`}
      >
        <DemoBanner />
        <SyncNotice />
        {hasDesktopBar && <DesktopBar />}
        {children}
      </main>
      {hasTabBar && <TabBar />}
    </div>
  );
}
