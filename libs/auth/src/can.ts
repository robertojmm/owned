import type { SessionUser } from './auth';
import { roles } from './roles';
import type { statement } from './statements';

export type CatalogPermission = (typeof statement)['catalog'][number];

export function canInCatalog({ role }: SessionUser, permission: CatalogPermission): boolean {
  return (role ?? '')
    .split(',')
    .some(
      name =>
        Object.hasOwn(roles, name) &&
        roles[name as keyof typeof roles].authorize({ catalog: [permission] }).success,
    );
}
