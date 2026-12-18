import './styles.css';
import './i18n';

import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';

import { App } from './app';
import { startSession } from './auth/auth-client';
import { deviceShelves, queryClient, restoreDevice } from './device';
import { listenForInstall } from './pwa/install';

const user = startSession();
listenForInstall();

if (user) {
  await restoreDevice(user.id).catch(console.error);
}
deviceShelves.keepUpdated();

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
