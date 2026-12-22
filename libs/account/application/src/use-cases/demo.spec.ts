import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { DemosFullException } from '../exceptions/demos-full.exception';
import { FixedClock, InMemoryDemoAccounts, RecordedDemoLibrary } from '../test-support/fakes';
import { CloseExpiredDemosUseCase } from './close-expired-demos.use-case';
import { MAX_OPEN_DEMOS, StartDemoUseCase } from './start-demo.use-case';

let clock: FixedClock;
let accounts: InMemoryDemoAccounts;
let library: RecordedDemoLibrary;
let startDemo: StartDemoUseCase;
let closeExpired: CloseExpiredDemosUseCase;

beforeEach(() => {
  clock = new FixedClock();
  accounts = new InMemoryDemoAccounts(clock);
  library = new RecordedDemoLibrary();
  startDemo = new StartDemoUseCase(accounts, library, clock);
  closeExpired = new CloseExpiredDemosUseCase(accounts, clock);
});

test('opens a demo with books in it, for one day', async () => {
  const started = await startDemo.execute();

  assert.deepEqual(started, {
    cookies: ['session=demo-1'],
    expiresAt: new Date('2026-12-23T10:00:00Z'),
  });
  assert.deepEqual(library.filled, [{ userId: 'demo-1', today: clock.time }]);
});

test('closes the demo again if its books could not be put in', async () => {
  library.error = new Error('down');

  await assert.rejects(startDemo.execute(), /down/);
  assert.equal(accounts.opened.size, 0);
});

test('refuses more demos than it can hold, counting only those still open', async () => {
  clock.time = new Date('2026-12-21T09:00:00Z');
  await startDemo.execute();
  clock.time = new Date('2026-12-22T10:00:00Z');

  for (let index = 0; index < MAX_OPEN_DEMOS; index++) {
    await startDemo.execute();
  }

  await assert.rejects(startDemo.execute(), DemosFullException);
});

test('closes the demos opened more than a day ago', async () => {
  clock.time = new Date('2026-12-21T09:59:00Z');
  await startDemo.execute();
  clock.time = new Date('2026-12-21T10:01:00Z');
  await startDemo.execute();
  clock.time = new Date('2026-12-22T10:00:00Z');

  assert.deepEqual(await closeExpired.execute(), { closedCount: 1 });
  assert.deepEqual([...accounts.opened.keys()], ['demo-2']);
});
