import type { Migration } from 'kysely/migration';

import * as betterAuth from './001_better_auth';
import * as adminAccount from './002_admin_account';
import * as catalog from './003_catalog';
import * as collection from './004_collection';

/** Listed here, rather than read from the disk, because Vercel only deploys the files we import. */
export const MIGRATIONS: Record<string, Migration> = {
  '001_better_auth': betterAuth,
  '002_admin_account': adminAccount,
  '003_catalog': catalog,
  '004_collection': collection,
};
