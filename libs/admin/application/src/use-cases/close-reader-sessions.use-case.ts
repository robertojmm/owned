import { UseCase } from '@owned/domain-driven-design-application';

import type { AdminLog } from '../ports/admin-log';
import type { ManagedReaders } from '../ports/managed-readers';
import { type Actor, findManageable } from '../services/manageable-reader';

export interface CloseReaderSessionsInput extends Actor {
  userId: string;
}

export class CloseReaderSessionsUseCase extends UseCase<CloseReaderSessionsInput, void> {
  constructor(
    private readonly readers: ManagedReaders,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, userId }: CloseReaderSessionsInput): Promise<void> {
    const reader = await findManageable(this.readers, userId);

    await this.readers.closeSessions(userId);
    await this.log.record({
      adminId,
      adminName,
      action: 'close-sessions',
      targetName: reader.username,
      detail: null,
    });
  }
}
