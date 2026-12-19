import type { Database } from '@owned/database';
import { type Clock, UseCase } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import type { KyselyUnitOfWork } from '@owned/kysely-unit-of-work';
import type { EntryJournal } from '@owned/sync-journal';
import {
  type DeviceOperation,
  Hlc,
  isReadingChange,
  toEntryState,
  toReadingState,
} from '@owned/sync-protocol';

import type { EntryOperations } from '../services/entry-operations';
import type { OperationOutcome } from '../services/operation-outcome';
import type { ReadingOperations } from '../services/reading-operations';

export const MAX_OPERATIONS_AT_ONCE = 100;
export const CLOCK_TOLERANCE_IN_MS = 5 * 60 * 1000;

export type OperationResult = OperationOutcome & { id: string };

export interface PushOperationsInput {
  userId: string;
  operations: DeviceOperation[];
}

export interface PushedOperations {
  results: OperationResult[];
  serverTime: number;
}

export class PushOperationsUseCase extends UseCase<PushOperationsInput, PushedOperations> {
  constructor(
    private readonly entryOperations: EntryOperations,
    private readonly readingOperations: ReadingOperations,
    private readonly journal: EntryJournal,
    private readonly uow: KyselyUnitOfWork<Database>,
    private readonly clock: Clock,
  ) {
    super();
  }

  async execute({ userId, operations }: PushOperationsInput): Promise<PushedOperations> {
    const results: OperationResult[] = [];

    for (const operation of operations) {
      results.push({ id: operation.id, ...(await this.push(userId, operation)) });
    }

    return { results, serverTime: this.clock.now().getTime() };
  }

  private async push(userId: string, operation: DeviceOperation): Promise<OperationOutcome> {
    const apply = this.prepare(userId, operation);

    if (!apply) {
      return { status: 'rejected', reason: 'invalid' };
    }

    return this.uow.run(async () => {
      await this.journal.lock(userId);
      const known = await this.findOutcome(userId, operation.id);

      if (known) {
        return known;
      }
      if (
        Hlc.fromString(operation.hlc).isAheadOf(this.clock.now().getTime(), CLOCK_TOLERANCE_IN_MS)
      ) {
        return { status: 'rejected', reason: 'clock-ahead' };
      }

      const outcome = await apply();
      await this.keepOutcome(userId, operation.id, outcome);

      return outcome;
    });
  }

  private prepare(
    userId: string,
    operation: DeviceOperation,
  ): (() => Promise<OperationOutcome>) | undefined {
    try {
      if (isReadingChange(operation)) {
        const state = toReadingState(operation);

        return () => this.readingOperations.apply(userId, operation, state);
      }

      const state = toEntryState(operation);

      return () => this.entryOperations.apply(userId, state);
    } catch (error) {
      if (error instanceof DomainException) {
        return undefined;
      }

      throw error;
    }
  }

  private async findOutcome(
    userId: string,
    operationId: string,
  ): Promise<OperationOutcome | undefined> {
    const row = await this.uow.db
      .selectFrom('processedOperation')
      .select(['status', 'reason'])
      .where('userId', '=', userId)
      .where('operationId', '=', operationId)
      .executeTakeFirst();

    return (
      row && ({ status: row.status, ...(row.reason && { reason: row.reason }) } as OperationOutcome)
    );
  }

  private async keepOutcome(
    userId: string,
    operationId: string,
    outcome: OperationOutcome,
  ): Promise<void> {
    await this.uow.db
      .insertInto('processedOperation')
      .values({
        userId,
        operationId,
        status: outcome.status,
        reason: outcome.status === 'rejected' ? outcome.reason : null,
      })
      .execute();
  }
}
