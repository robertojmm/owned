import {
  AccountTable,
  BookSourceTable,
  BookTable,
  EditionTable,
  OwnedBookTable,
  SyncTables,
  UserTable,
  WantedBookTable,
} from './db-tables/index';

export interface Database
  extends AccountTable,
    BookSourceTable,
    BookTable,
    EditionTable,
    OwnedBookTable,
    SyncTables,
    UserTable,
    WantedBookTable {}
