import { UseCase } from '@owned/domain-driven-design-application';

import type { AdminLog } from '../ports/admin-log';
import type { ManagedReaders } from '../ports/managed-readers';
import { type Actor, findManageable } from '../services/manageable-reader';

export interface UnbanReaderInput extends Actor {
  userId: string;
}

export class UnbanReaderUseCase extends UseCase<UnbanReaderInput, void> {
  constructor(
    private readonly readers: ManagedReaders,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, userId }: UnbanReaderInput): Promise<void> {
    const reader = await findManageable(this.readers, userId);

    await this.readers.unban(userId);
    await this.log.record({
      adminId,
      adminName,
      action: 'unban',
      targetName: reader.username,
      detail: null,
    });
  }
}
