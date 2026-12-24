import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import { forgetDevice } from '../device';
import { forgetPushOnThisDevice } from '../notifications/push';
import { forgetProfile } from '../profile/remembered-profile';
import { type RememberedUser, readRememberedUser, rememberUser } from './remembered-user';

export const authClient = createAuthClient({
  baseURL: window.location.origin,
  plugins: [usernameClient()],
});

export function startSession(): RememberedUser | null {
  const user = readRememberedUser(localStorage);

  if (user) {
    authClient.hydrateSession({ user } as Parameters<typeof authClient.hydrateSession>[0]);
  }

  authClient.$store.atoms.session.subscribe(state => rememberUser(localStorage, state));

  return user;
}

export async function signOut(userId: string): Promise<boolean> {
  await forgetPushOnThisDevice().catch(console.error);
  const { error } = await authClient.signOut();

  if (error) {
    return false;
  }
  forgetProfile(localStorage, userId);
  await forgetDevice(userId).catch(console.error);

  return true;
}

export function useSession() {
  return authClient.useSession();
}

export function isAdmin(user: object): boolean {
  return 'role' in user && user.role === 'admin';
}

export function canCurate(user: object): boolean {
  return (
    'role' in user &&
    typeof user.role === 'string' &&
    user.role.split(',').some(role => role === 'admin' || role === 'reviewer')
  );
}

export function isDemo(user?: object): boolean {
  return Boolean(user && 'role' in user && user.role === 'demo');
}

export function nameOf(user?: Pick<RememberedUser, 'name' | 'username' | 'displayUsername'>) {
  return user?.displayUsername ?? user?.username ?? user?.name ?? '';
}
