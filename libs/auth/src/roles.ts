import { adminAc, defaultStatements } from 'better-auth/plugins/organization/access';

import { accessControl } from './statements';

const reader = accessControl.newRole({
  ...defaultStatements,
});

const demo = accessControl.newRole({
  ...reader.statements,
});

const manager = accessControl.newRole({
  ...reader.statements,
});

const admin = accessControl.newRole({
  ...manager.statements,
  ...adminAc.statements,
  catalog: ['share'],
});

export const roles = { reader, demo, manager, admin };
