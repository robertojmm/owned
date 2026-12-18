import { onlineManager, QueryClient } from '@tanstack/react-query';

import { deviceDatabase } from './device-database';
import { DeviceShelves } from './device-shelves';

onlineManager.setOnline(navigator.onLine);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', refetchOnReconnect: true },
    mutations: { networkMode: 'always' },
  },
});

export const deviceShelves = new DeviceShelves(deviceDatabase, queryClient);
