import { NewPassword, RecoveryCode } from '@owned/account-domain';
import { type UnitOfWork, UseCase } from '@owned/domain-driven-design-application';

import { RecoveryRefusedException } from '../exceptions/recovery-refused.exception';
import type { Credentials } from '../ports/credentials';
import type { RecoveryCodeRepository } from '../ports/recovery-code.repository';
import type { RecoveryCodeSecrets } from '../ports/recovery-code-secrets';
import type { RecoveryCodeView } from './create-recovery-code.use-case';

export interface RecoverAccountInput {
  username: string;
  code: string;
  newPassword: string;
}

export class RecoverAccountUseCase extends UseCase<RecoverAccountInput, RecoveryCodeView> {
  constructor(
    private readonly credentials: Credentials,
    private readonly codes: RecoveryCodeRepository,
    private readonly secrets: RecoveryCodeSecrets,
    private readonly uow: UnitOfWork,
  ) {
    super();
  }

  async execute(input: RecoverAccountInput): Promise<RecoveryCodeView> {
    const code = RecoveryCode.fromString(input.code);
    const newPassword = NewPassword.create(input.newPassword);
    const userId = await this.credentials.findUserId(input.username.trim().toLowerCase());
    const next = this.secrets.generate();

    await this.uow.run(async () => {
      if (!userId || !(await this.codes.consume(userId, this.secrets.hash(code)))) {
        throw new RecoveryRefusedException();
      }

      await this.credentials.replacePassword(userId, await this.credentials.hash(newPassword));
      await this.codes.save(userId, this.secrets.hash(next));
    });

    return { code: next.toString() };
  }
}
