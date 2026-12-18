import { useSession } from '../auth/auth-client';
import { usePendingBooks, useShelf } from '../collection/api';

export function useCounts() {
  const { data: session } = useSession();
  const userId = session?.user.id ?? '';
  const isEnabled = Boolean(session);
  const owned = useShelf(userId, 'owned', isEnabled);
  const wanted = useShelf(userId, 'wanted', isEnabled);
  const pending = usePendingBooks(userId, isEnabled);

  return {
    owned: owned.data?.length,
    wanted: wanted.data?.length,
    pending: pending.data?.length,
    completing: owned.data?.filter(book => !book.bookId).length,
  };
}
