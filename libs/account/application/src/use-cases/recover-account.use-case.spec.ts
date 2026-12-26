import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { InvalidPasswordException, InvalidRecoveryCodeException } from '@owned/account-domain';
import { UserId } from '@owned/shared-kernel';

import { RecoveryRefusedException } from '../exceptions/recovery-refused.exception';
import { GetRecoveryCodeStatusQuery } from '../queries/get-recovery-code-status.query';
import {
  CountingSecrets,
  ImmediateUnitOfWork,
  InMemoryCredentials,
  InMemoryRecoveryCodes,
} from '../test-support/fakes';
import { CreateRecoveryCodeUseCase } from './create-recovery-code.use-case';
import { RecoverAccountUseCase } from './recover-account.use-case';

function setUp() {
  const codes = new InMemoryRecoveryCodes();
  const secrets = new CountingSecrets();
  const credentials = new InMemoryCredentials();
  const userId = credentials.add('ana_reads');
  const uow = new ImmediateUnitOfWork();

  return {
    codes,
    credentials,
    userId,
    create: new CreateRecoveryCodeUseCase(codes, secrets),
    uow,
    recover: new RecoverAccountUseCase(credentials, codes, secrets, uow),
    status: new GetRecoveryCodeStatusQuery(codes),
  };
}

describe('Recovery codes', () => {
  test('a reader without a code is told so', async () => {
    const { status, userId } = setUp();

    assert.deepEqual(await status.execute({ userId: userId.toPrimitives() }), { hasCode: false });
  });

  test('a new code is shown once, and only its hash is kept', async () => {
    const { create, codes, status, userId } = setUp();

    const { code } = await create.execute({ userId: userId.toPrimitives() });

    assert.match(code, /^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
    assert.equal(
      codes.saved.get(userId.toPrimitives())?.hash,
      `hashed:${code.replaceAll('-', '')}`,
    );
    assert.equal((await status.execute({ userId: userId.toPrimitives() })).hasCode, true);
  });

  test('the code opens the account with a new password, and is swapped for another', async () => {
    const { create, recover, credentials, userId, uow } = setUp();
    const { code } = await create.execute({ userId: userId.toPrimitives() });

    const next = await recover.execute({
      username: '  Ana_Reads ',
      code: code.toLowerCase(),
      newPassword: 'a new password',
    });

    assert.equal(credentials.passwords.get(userId.toPrimitives()), 'a new password');
    assert.notEqual(next.code, code);
    assert.equal(uow.runs, 1, 'the code, the password and the new code change together');
    await assert.rejects(
      recover.execute({ username: 'ana_reads', code, newPassword: 'once more, please' }),
      RecoveryRefusedException,
    );
    await recover.execute({
      username: 'ana_reads',
      code: next.code,
      newPassword: 'once more, please',
    });
  });

  test('creating a code makes the one before useless', async () => {
    const { create, recover, userId } = setUp();
    const { code: old } = await create.execute({ userId: userId.toPrimitives() });
    await create.execute({ userId: userId.toPrimitives() });

    await assert.rejects(
      recover.execute({ username: 'ana_reads', code: old, newPassword: 'a new password' }),
      RecoveryRefusedException,
    );
  });

  test('nobody can tell a wrong code from a wrong name', async () => {
    const { create, recover, credentials, userId } = setUp();
    const { code } = await create.execute({ userId: userId.toPrimitives() });
    const other = credentials.add('luis');

    for (const username of ['nobody', 'luis']) {
      await assert.rejects(
        recover.execute({ username, code, newPassword: 'a new password' }),
        RecoveryRefusedException,
      );
    }
    assert.equal(credentials.passwords.size, 0);
    assert.ok(other instanceof UserId);
  });

  test('a badly typed code or a short password is turned down before anything is looked up', async () => {
    const { recover } = setUp();

    await assert.rejects(
      recover.execute({ username: 'ana_reads', code: 'nope', newPassword: 'a new password' }),
      InvalidRecoveryCodeException,
    );
    await assert.rejects(
      recover.execute({ username: 'ana_reads', code: '0000-0000-0000-0000', newPassword: 'short' }),
      InvalidPasswordException,
    );
  });
});
