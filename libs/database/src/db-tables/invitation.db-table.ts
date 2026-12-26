import { ColumnType } from 'kysely';

export interface InvitationTable {
  invitation: InvitationTuple;
}

export interface InvitationTuple {
  codeHash: string;
  invitedBy: string | null;
  userId: string | null;
  createdAt: ColumnType<Date, Date | undefined, Date>;
  expiresAt: Date;
  usedAt: Date | null;
}
