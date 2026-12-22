import { UseCase } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { RecoveryCodeRepository } from '../ports/recovery-code.repository';
import type { RecoveryCodeSecrets } from '../ports/recovery-code-secrets';

export interface CreateRecoveryCodeInput {
  userId: string;
}

export interface RecoveryCodeView {
  code: string;
}

export class CreateRecoveryCodeUseCase extends UseCase<CreateRecoveryCodeInput, RecoveryCodeView> {
  constructor(
    private readonly codes: RecoveryCodeRepository,
    private readonly secrets: RecoveryCodeSecrets,
  ) {
    super();
  }

  async execute(input: CreateRecoveryCodeInput): Promise<RecoveryCodeView> {
    const userId = UserId.fromString(input.userId);
    const code = this.secrets.generate();

    await this.codes.save(userId, this.secrets.hash(code));

    return { code: code.toString() };
  }
}
