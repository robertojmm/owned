export interface ManagedReader {
  userId: string;
  username: string;
  role: string;
}

export abstract class ManagedReaders {
  abstract find(userId: string): Promise<ManagedReader | undefined>;
  abstract ban(userId: string, reason: string | null): Promise<void>;
  abstract unban(userId: string): Promise<void>;
  abstract setRole(userId: string, role: string): Promise<void>;
  abstract closeSessions(userId: string): Promise<void>;
  abstract remove(userId: string): Promise<void>;
}
