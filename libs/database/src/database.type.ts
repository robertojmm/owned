import {
  AccountTable,
  BookSourceTable,
  BookTable,
  EditionTable,
  UserTable,
} from './db-tables/index';

export interface Database
  extends AccountTable,
    BookSourceTable,
    BookTable,
    EditionTable,
    UserTable {}
