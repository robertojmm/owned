import { AccountTable, UserTable } from './db-tables/index';

export interface Database extends AccountTable, UserTable {}
