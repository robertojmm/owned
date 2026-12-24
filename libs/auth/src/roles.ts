import { adminAc, defaultStatements } from 'better-auth/plugins/organization/access';

import { accessControl } from './statements';

const reader = accessControl.newRole({
  ...defaultStatements,
});

const demo = accessControl.newRole({
  ...reader.statements,
});

const reviewer = accessControl.newRole({
  ...reader.statements,
  catalog: ['curate'],
});

const admin = accessControl.newRole({
  ...reader.statements,
  ...adminAc.statements,
  catalog: ['share', 'curate'],
});

export const roles = { reader, demo, reviewer, admin };
