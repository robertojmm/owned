import { randomUUID } from 'node:crypto';
import { test as base } from '@playwright/test';

import { Device } from './device';

const PASSWORD = 'Password1234!';

interface Reader {
  username: string;
  password: string;
}

interface Fixtures {
  reader: Reader;
  phone: Device;
  tablet: Device;
}

export const test = base.extend<Fixtures>({
  reader: async ({ request }, use) => {
    const reader = { username: newUsername(), password: PASSWORD };
    const answer = await request.post('/api/auth/sign-up/email', {
      data: {
        ...reader,
        name: reader.username,
        email: `${reader.username}@no-email.invalid`,
      },
    });

    if (!answer.ok()) {
      throw new Error(`Cannot sign up: ${await answer.text()}`);
    }
    await use(reader);
  },
  phone: async ({ browser, reader }, use) => {
    const device = await Device.open(browser, reader);
    await use(device);
    await device.close();
  },
  tablet: async ({ browser, reader }, use) => {
    const device = await Device.open(browser, reader);
    await use(device);
    await device.close();
  },
});

export { expect } from '@playwright/test';

export function newUsername(): string {
  return `r${randomUUID().replaceAll('-', '').slice(0, 15)}`;
}
