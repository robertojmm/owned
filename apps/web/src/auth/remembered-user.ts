const STORAGE_KEY = 'owned:user';

export interface RememberedUser {
  id: string;
  name: string;
  username?: string | null;
  displayUsername?: string | null;
  role?: string | null;
  createdAt?: string | Date;
}

interface SessionState {
  data: { user: RememberedUser } | null;
  error: { status?: number } | null;
  isPending: boolean;
}

export function rememberUser(
  storage: Pick<Storage, 'setItem' | 'removeItem'>,
  { data, error, isPending }: SessionState,
): void {
  if (data) {
    const { id, name, username, displayUsername, role, createdAt } = data.user;

    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        id,
        name,
        username,
        displayUsername,
        role,
        createdAt,
      } satisfies RememberedUser),
    );
  } else if (!isPending && (!error || error.status === 401)) {
    storage.removeItem(STORAGE_KEY);
  }
}

export function readRememberedUser(storage: Pick<Storage, 'getItem'>): RememberedUser | null {
  try {
    const user = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');

    return typeof user?.id === 'string' && typeof user.name === 'string' ? user : null;
  } catch {
    return null;
  }
}
