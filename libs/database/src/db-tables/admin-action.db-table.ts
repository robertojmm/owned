import { ColumnType } from 'kysely';

export interface AdminActionTable {
  adminAction: AdminActionTuple;
}

export interface AdminActionTuple {
  id: string;
  adminId: string | null;
  adminName: string;
  action: string;
  targetName: string;
  detail: string | null;
  createdAt: ColumnType<Date, Date | undefined, never>;
}
