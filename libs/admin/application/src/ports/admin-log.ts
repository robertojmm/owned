export const ADMIN_ACTIONS = [
  'ban',
  'unban',
  'close-sessions',
  'remove-reader',
  'remove-review',
  'dismiss-reports',
  'correct-book',
  'correct-edition',
  'merge-books',
  'make-reviewer',
  'unmake-reviewer',
  'accept-suggestion',
  'reject-suggestion',
  'share-book',
  'refresh-book',
  'choose-cover',
  'restore-cover',
] as const;

export type AdminActionName = (typeof ADMIN_ACTIONS)[number];

export interface AdminActionEntry {
  adminId: string;
  adminName: string;
  action: AdminActionName;
  targetName: string;
  detail: string | null;
}

export interface LoggedAdminAction extends AdminActionEntry {
  id: string;
  createdAt: Date;
}

export abstract class AdminLog {
  abstract record(entry: AdminActionEntry): Promise<void>;
  abstract latest(limit: number): Promise<LoggedAdminAction[]>;
}
