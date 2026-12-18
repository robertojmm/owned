import type { QueryClient } from '@tanstack/react-query';

import { shelfKey } from '../collection/shelf-key';
import type { ShelfBook, ShelfList } from '../collection/types';
import type { DeviceDatabase } from './device-database';

const LISTS: ShelfList[] = ['owned', 'wanted'];

export class DeviceShelves {
  private readonly lastSaved = new Map<string, unknown>();

  constructor(
    private readonly database: DeviceDatabase,
    private readonly queryClient: QueryClient,
  ) {}

  async restore(userId: string): Promise<void> {
    const shelves = await this.database.shelves.bulkGet(
      LISTS.map((list): [string, ShelfList] => [userId, list]),
    );

    for (const shelf of shelves) {
      if (shelf) {
        const key = shelfKey(userId, shelf.list);

        this.lastSaved.set(JSON.stringify(key), shelf.books);
        this.queryClient.setQueryData(key, shelf.books, { updatedAt: shelf.savedAt });
      }
    }
  }

  keepUpdated(): () => void {
    return this.queryClient.getQueryCache().subscribe(({ type, query }) => {
      const [scope, userId, name, list] = query.queryKey;

      if (type === 'updated' && scope === 'collection' && name === 'shelf') {
        this.save(String(userId), list as ShelfList, query.state.data).catch(console.error);
      }
    });
  }

  async forget(userId: string): Promise<void> {
    for (const list of LISTS) {
      const key = shelfKey(userId, list);

      await this.queryClient.cancelQueries({ queryKey: key });
      this.queryClient.removeQueries({ queryKey: key });
      this.lastSaved.delete(JSON.stringify(key));
    }
    await this.database.shelves.bulkDelete(
      LISTS.map((list): [string, ShelfList] => [userId, list]),
    );
  }

  private async save(userId: string, list: ShelfList, data: unknown): Promise<void> {
    const key = JSON.stringify(shelfKey(userId, list));

    if (!data || this.lastSaved.get(key) === data) {
      return;
    }
    this.lastSaved.set(key, data);
    await this.database.shelves.put({
      userId,
      list,
      books: data as ShelfBook[],
      savedAt: Date.now(),
    });
  }
}
