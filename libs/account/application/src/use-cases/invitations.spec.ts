import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvalidPasswordException } from '@owned/account-domain';
import { UserId } from '@owned/shared-kernel';

import { InvitationClosedException } from '../exceptions/invitation-closed.exception';
import { TooManyInvitationsException } from '../exceptions/too-many-invitations.exception';
import { UsernameTakenException } from '../exceptions/username-taken.exception';
import { CheckInvitationQuery } from '../queries/check-invitation.query';
import { GetInvitationAllowanceQuery } from '../queries/get-invitation-allowance.query';
import {
  CountingInvitationSecrets,
  FixedClock,
  ImmediateUnitOfWork,
  InMemoryInvitations,
  InMemorySignUps,
} from '../test-support/fakes';
import { CreateInvitationUseCase } from './create-invitation.use-case';
import { DeleteExpiredInvitationsUseCase } from './delete-expired-invitations.use-case';
import { SignUpWithInvitationUseCase } from './sign-up-with-invitation.use-case';

const EIGHT_DAYS_IN_MS = 8 * 24 * 60 * 60 * 1000;
const PASSWORD = 'Password1234!';

function setUp() {
  const invitations = new InMemoryInvitations();
  const secrets = new CountingInvitationSecrets();
  const signUps = new InMemorySignUps();
  const uow = new ImmediateUnitOfWork();
  const clock = new FixedClock();
  const ana = UserId.generate().toPrimitives();

  return {
    invitations,
    signUps,
    uow,
    clock,
    ana,
    invite: (userId = ana, isAdmin = false) =>
      new CreateInvitationUseCase(invitations, secrets, uow, clock).execute({ userId, isAdmin }),
    check: (code: string) =>
      new CheckInvitationQuery(invitations, secrets, clock).execute({ code }),
    allowance: (userId = ana, isAdmin = false) =>
      new GetInvitationAllowanceQuery(invitations, clock).execute({ userId, isAdmin }),
    signUp: (code: string, username: string, password = PASSWORD) =>
      new SignUpWithInvitationUseCase(invitations, secrets, signUps, clock).execute({
        code,
        username,
        password,
        client: {},
      }),
    deleteExpired: () => new DeleteExpiredInvitationsUseCase(invitations, clock).execute(),
  };
}

describe('Invitations', () => {
  test('an invitation is open for 7 days, remembers who sent it, and keeps only its hash', async () => {
    const { invite, check, invitations, ana, uow } = setUp();

    const { code, expiresAt } = await invite();

    assert.equal(expiresAt, '2026-12-29T10:00:00.000Z');
    assert.deepEqual(await check(code), { isOpen: true });
    assert.equal(invitations.saved.get(`hashed:${code}`)?.inviterId, ana);
    assert.deepEqual(invitations.locked, [ana]);
    assert.equal(uow.runs, 1);
  });

  test('a member can have 3 invitations waiting, whatever the others do', async () => {
    const { invite, allowance } = setUp();
    const other = UserId.generate().toPrimitives();

    await invite();
    await invite();
    await invite(other);
    await invite();

    await assert.rejects(invite(), TooManyInvitationsException);
    assert.deepEqual(await allowance(), { waitingCount: 3, maxWaiting: 3 });
    await invite(other);
  });

  test('the admin can have as many waiting as they want', async () => {
    const { invite, allowance, ana } = setUp();

    for (let index = 0; index < 5; index++) {
      await invite(ana, true);
    }

    assert.deepEqual(await allowance(ana, true), { waitingCount: 5, maxWaiting: null });
  });

  test('a used invitation leaves room for another', async () => {
    const { invite, signUp } = setUp();
    const { code } = await invite();
    await invite();
    await invite();

    await signUp(code, 'new_friend');

    await invite();
  });

  test('expired invitations leave room for others, and are deleted by the daily cron', async () => {
    const { invite, check, clock, deleteExpired, invitations, signUp } = setUp();
    const { code: used } = await invite();
    await signUp(used, 'early_friend');
    const { code } = await invite();
    await invite();
    await invite();

    clock.time = new Date(clock.time.getTime() + EIGHT_DAYS_IN_MS);

    assert.deepEqual(await check(code), { isOpen: false });
    await invite();
    assert.deepEqual(await deleteExpired(), { deletedCount: 3 });
    assert.equal(invitations.saved.size, 2);
  });

  test('an invitation creates one account', async () => {
    const { invite, check, signUp, signUps, invitations } = setUp();
    const { code } = await invite();

    assert.deepEqual(await signUp(code, 'new_friend'), { cookies: ['session=new_friend'] });
    assert.deepEqual(await check(code), { isOpen: false });
    assert.equal(
      invitations.saved.get(`hashed:${code}`)?.userId,
      signUps.accounts.get('new_friend')?.toPrimitives(),
    );
    await assert.rejects(signUp(code, 'another_one'), InvitationClosedException);
  });

  test('a mistake in the form does not use up the invitation', async () => {
    const { invite, check, signUp, signUps } = setUp();
    const { code } = await invite();

    await assert.rejects(signUp(code, 'new_friend', 'short'), InvalidPasswordException);
    signUps.error = new UsernameTakenException();
    await assert.rejects(signUp(code, 'taken'), UsernameTakenException);
    assert.deepEqual(await check(code), { isOpen: true });

    signUps.error = undefined;
    await signUp(code, 'new_friend');
  });

  test('two people cannot use the same invitation at once', async () => {
    const { invite, signUp, signUps } = setUp();
    const { code } = await invite();

    const results = await Promise.allSettled([signUp(code, 'first'), signUp(code, 'second')]);

    assert.deepEqual(
      results.map(result => result.status),
      ['fulfilled', 'rejected'],
    );
    assert.equal(signUps.accounts.size, 1);
  });

  test('an expired or unknown invitation is turned down', async () => {
    const { invite, check, clock, signUp } = setUp();
    const { code } = await invite();
    clock.time = new Date(clock.time.getTime() + EIGHT_DAYS_IN_MS);

    await assert.rejects(signUp(code, 'too_late'), InvitationClosedException);
    await assert.rejects(signUp('b'.repeat(32), 'unknown'), InvitationClosedException);
    await assert.rejects(signUp('not a code', 'unknown'), InvitationClosedException);
    assert.deepEqual(await check('not a code'), { isOpen: false });
  });
});
