export interface OpenedDemo {
  userId: string;
  cookies: string[];
}

export abstract class DemoAccounts {
  abstract open(): Promise<OpenedDemo>;
  abstract countOpenedSince(since: Date): Promise<number>;
  abstract close(userId: string): Promise<void>;
  abstract closeOpenedBefore(before: Date): Promise<number>;
}
