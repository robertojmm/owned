import './styles.css';
import './i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './app';
import { startSession } from './auth/auth-client';
import { deviceCopies, queryClient, restoreDevice } from './device';
import { deviceDatabase } from './device/device-database';
import { discardFrozenPages } from './device/discard-frozen-pages';
import { listenForInstall } from './pwa/install';

const user = startSession();
listenForInstall();
discardFrozenPages(deviceDatabase.open());

if (user) {
  await restoreDevice(user.id).catch(console.error);
}
deviceCopies.keepUpdated();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
