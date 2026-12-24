import { UseCase } from '@owned/domain-driven-design-application';

import { DemoNotReviewerException } from '../exceptions/demo-not-reviewer.exception';
import type { AdminLog } from '../ports/admin-log';
import type { ManagedReaders } from '../ports/managed-readers';
import { type Actor, findManageable } from '../services/manageable-reader';

export const READER_ROLE = 'reader';
export const REVIEWER_ROLE = 'reviewer';
const DEMO_ROLE = 'demo';

export interface SetReviewerInput extends Actor {
  userId: string;
  isReviewer: boolean;
}

export class SetReviewerUseCase extends UseCase<SetReviewerInput, void> {
  constructor(
    private readonly readers: ManagedReaders,
    private readonly log: AdminLog,
  ) {
    super();
  }

  async execute({ adminId, adminName, userId, isReviewer }: SetReviewerInput): Promise<void> {
    const reader = await findManageable(this.readers, userId);
    const roles = reader.role.split(',');

    if (roles.includes(DEMO_ROLE)) {
      throw new DemoNotReviewerException();
    }
    if (roles.includes(REVIEWER_ROLE) === isReviewer) {
      return;
    }

    await this.readers.setRole(userId, isReviewer ? REVIEWER_ROLE : READER_ROLE);
    if (!isReviewer) {
      await this.readers.closeSessions(userId);
    }
    await this.log.record({
      adminId,
      adminName,
      action: isReviewer ? 'make-reviewer' : 'unmake-reviewer',
      targetName: reader.username,
      detail: null,
    });
  }
}
