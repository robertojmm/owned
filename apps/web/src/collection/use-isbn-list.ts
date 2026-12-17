import { useEffect, useState } from 'react';

function storageKey(userId: string): string {
  return `owned:isbn-list:${userId}`;
}

function readList(userId: string): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey(userId)) ?? '[]');

    return Array.isArray(stored) ? stored.filter(isbn => typeof isbn === 'string') : [];
  } catch {
    return [];
  }
}

export function useIsbnList(userId: string) {
  const [list, setList] = useState(() => readList(userId));

  useEffect(() => {
    if (list.length > 0) {
      localStorage.setItem(storageKey(userId), JSON.stringify(list));
    } else {
      localStorage.removeItem(storageKey(userId));
    }
  }, [userId, list]);

  return [list, setList] as const;
}
