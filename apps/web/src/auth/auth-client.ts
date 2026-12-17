import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: window.location.origin,
  plugins: [usernameClient()],
});

export function useSession() {
  return authClient.useSession();
}

export function isAdmin(user: object): boolean {
  return 'role' in user && user.role === 'admin';
}
