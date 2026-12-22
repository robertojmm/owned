import { UseCase } from '@owned/domain-driven-design-application';

import type { AdminLog } from '../ports/admin-log';
import type { ManagedReaders } from '../ports/managed-readers';
import { type Actor, cleanReason, findManageable } from '../services/manageable-reader';

export interface BanReaderInput extends Actor {
  userId: string;
  reason?: string | null;
}

export class BanReaderUseCase extends UseCase<BanReaderInput, void> {
  constructor(
    private readonly readers: ManagedReaders,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, userId, reason }: BanReaderInput): Promise<void> {
    const reader = await findManageable(this.readers, userId);
    const detail = cleanReason(reason);

    await this.readers.ban(userId, detail);
    await this.log.record({
      adminId,
      adminName,
      action: 'ban',
      targetName: reader.username,
      detail,
    });
  }
}
