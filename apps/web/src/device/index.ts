import { onlineManager, QueryClient } from '@tanstack/react-query';

import { getJson, postJson } from '../api/client';
import { refreshCollection } from '../collection/shelf-query';
import { refreshReadings } from '../reading/readings-query';
import { DeviceChanges, type NewDeviceChange } from './device-changes';
import { DeviceCopies } from './device-copies';
import { type DeviceChange, deviceDatabase } from './device-database';
import { type PullAnswer, type PushAnswer, Synchroniser } from './synchroniser';

const MAX_RESTORE_TIME_IN_MS = 2_000;

onlineManager.setOnline(navigator.onLine);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always', refetchOnReconnect: true },
    mutations: { networkMode: 'always' },
  },
});

export const deviceCopies = new DeviceCopies(deviceDatabase, queryClient);

const deviceChanges = new DeviceChanges(deviceDatabase);

const synchroniser = new Synchroniser(
  deviceChanges,
  {
    push: operations => postJson<PushAnswer>('sync/push', { operations }),
    pull: since => getJson<PullAnswer>(`sync/pull?since=${since}`),
  },
  async userId => {
    await Promise.all([
      refreshCollection(queryClient, userId),
      refreshReadings(queryClient, userId),
    ]);
  },
  async (name, work) => {
    await (navigator.locks ? navigator.locks.request(name, work) : work());
  },
);

const changesKey = (userId: string) => ['device', userId, 'changes'];

export function changesQuery(userId: string) {
  return {
    queryKey: changesKey(userId),
    queryFn: () => deviceChanges.findAll(userId),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
    refetchOnReconnect: false,
  };
}

export function syncQuery(userId: string) {
  return {
    queryKey: ['sync', userId],
    queryFn: async () => {
      await synchroniser.synchronise(userId);

      return Date.now();
    },
    retry: false,
    refetchOnReconnect: false,
  };
}

export function watchChanges(userId: string): () => void {
  return deviceChanges.watch(userId, changes => showChanges(userId, changes));
}

export function sendOnReconnect(userId: string): () => void {
  return onlineManager.subscribe(isOnline => {
    if (isOnline) {
      send(userId);
    }
  });
}

export async function addChanges(
  userId: string,
  changes: readonly NewDeviceChange[],
): Promise<void> {
  await deviceChanges.add(userId, changes);
  showChanges(userId, await deviceChanges.findAll(userId));
  send(userId);
}

function send(userId: string): void {
  const { queryKey } = syncQuery(userId);

  if (queryClient.isFetching({ queryKey })) {
    synchroniser.synchronise(userId).catch(() => undefined);
  } else {
    queryClient.refetchQueries({ queryKey }).catch(console.error);
  }
}

export async function forgetRejectedChanges(userId: string): Promise<void> {
  await deviceChanges.forgetRejected(userId);
}

export async function restoreDevice(userId: string): Promise<void> {
  const restored = Promise.all([
    deviceCopies.restore(userId),
    queryClient.prefetchQuery(changesQuery(userId)),
  ]);
  const timeOut = new Promise(resolve => setTimeout(resolve, MAX_RESTORE_TIME_IN_MS));

  await Promise.race([restored, timeOut]);
}

export async function forgetDevice(userId: string): Promise<void> {
  await Promise.all([deviceCopies.forget(userId), deviceChanges.forget(userId)]);
  queryClient.removeQueries({ queryKey: ['device', userId] });
}

function showChanges(userId: string, changes: DeviceChange[]): void {
  queryClient.setQueryData(changesKey(userId), changes);
}
