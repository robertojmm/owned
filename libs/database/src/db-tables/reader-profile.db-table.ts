import { Generated } from 'kysely';

export interface ReaderProfileTable {
  readerProfile: ReaderProfileTuple;
}

export interface ReaderProfileTuple {
  userId: string;
  avatarStyle: string;
  avatarSeed: string;
  isPublic: boolean;
  updatedAt: Generated<Date>;
}
