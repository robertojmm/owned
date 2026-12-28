import type { EntryList, Format } from '@owned/collection-domain';

export interface Register<Value> {
  value: Value;
  hlc: string;
}

export interface EntryLabel {
  title: string;
  coverUrl?: string;
}

export interface EntryState {
  key: string;
  list: EntryList;
  isbn?: string;
  isKept: Register<boolean>;
  bookId?: Register<string>;
  label?: Register<EntryLabel>;
  formats?: Register<Format[]>;
}
