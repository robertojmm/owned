import { createAccessControl } from 'better-auth/plugins';
import { defaultStatements } from 'better-auth/plugins/organization/access';

export const statement = {
  ...defaultStatements,
  catalog: ['share', 'curate'],
  project: ['create', 'share', 'update', 'delete'],
} as const;

export const accessControl = createAccessControl(statement);
