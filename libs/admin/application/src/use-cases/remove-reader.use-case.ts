import { UseCase } from '@owned/domain-driven-design-application';

import { ConfirmationMismatchException } from '../exceptions/confirmation-mismatch.exception';
import type { AdminLog } from '../ports/admin-log';
import type { ManagedReaders } from '../ports/managed-readers';
import { type Actor, cleanReason, findManageable } from '../services/manageable-reader';

export interface RemoveReaderInput extends Actor {
  userId: string;
  confirmation: string;
  reason?: string | null;
}

export class RemoveReaderUseCase extends UseCase<RemoveReaderInput, void> {
  constructor(
    private readonly readers: ManagedReaders,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({
    adminId,
    adminName,
    userId,
    confirmation,
    reason,
  }: RemoveReaderInput): Promise<void> {
    const reader = await findManageable(this.readers, userId);

    if (confirmation.trim().toLowerCase() !== reader.username.toLowerCase()) {
      throw new ConfirmationMismatchException();
    }

    await this.readers.remove(userId);
    await this.log.record({
      adminId,
      adminName,
      action: 'remove-reader',
      targetName: reader.username,
      detail: cleanReason(reason),
    });
  }
}
