import { usernameClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: window.location.origin,
  plugins: [usernameClient()],
});

export function useSession() {
  return authClient.useSession();
}
