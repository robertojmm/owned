import {
  AccountTable,
  BookSourceTable,
  BookTable,
  CatalogInformationTables,
  EditionTable,
  OwnedBookTable,
  ReadingTables,
  SyncTables,
  UserTable,
  WantedBookTable,
  WishListShareTable,
} from './db-tables/index';

export interface Database
  extends AccountTable,
    BookSourceTable,
    BookTable,
    CatalogInformationTables,
    EditionTable,
    OwnedBookTable,
    ReadingTables,
    SyncTables,
    UserTable,
    WantedBookTable,
    WishListShareTable {}
