import { hashKey, type QueryClient, type QueryKey } from '@tanstack/react-query';

export interface CopyStorage<Data> {
  find(userId: string): Promise<{ data: Data; savedAt: number } | undefined>;
  save(userId: string, data: Data, savedAt: number): Promise<unknown>;
  delete(userId: string): Promise<unknown>;
}

export class DeviceCopy<Data> {
  private readonly lastSaved = new Map<string, unknown>();

  constructor(
    private readonly queryClient: QueryClient,
    private readonly keyOf: (userId: string) => QueryKey,
    private readonly storage: CopyStorage<Data>,
  ) {}

  async restore(userId: string): Promise<void> {
    const saved = await this.storage.find(userId);

    if (saved && this.queryClient.getQueryData(this.keyOf(userId)) === undefined) {
      this.lastSaved.set(userId, saved.data);
      this.queryClient.setQueryData(this.keyOf(userId), saved.data, { updatedAt: saved.savedAt });
    }
  }

  keepUpdated(): () => void {
    return this.queryClient.getQueryCache().subscribe(({ type, query }) => {
      const userId = String(query.queryKey[1]);

      if (type === 'updated' && query.queryHash === hashKey(this.keyOf(userId))) {
        this.save(userId, query.state.data as Data | undefined).catch(console.error);
      }
    });
  }

  async forget(userId: string): Promise<void> {
    const queryKey = this.keyOf(userId);

    await this.queryClient.cancelQueries({ queryKey });
    this.queryClient.removeQueries({ queryKey });
    this.lastSaved.delete(userId);
    await this.storage.delete(userId);
  }

  private async save(userId: string, data: Data | undefined): Promise<void> {
    if (!data || this.lastSaved.get(userId) === data) {
      return;
    }
    this.lastSaved.set(userId, data);
    await this.storage.save(userId, data, Date.now());
  }
}
