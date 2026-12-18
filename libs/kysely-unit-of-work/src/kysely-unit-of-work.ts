import { AsyncLocalStorage } from 'node:async_hooks';
import type { Kysely, Transaction } from 'kysely';

import { UnitOfWork } from '@owned/domain-driven-design-application';

interface Work<Database> {
  transaction: Transaction<Database>;
  beforeCommit: (() => Promise<unknown>)[];
}

export class KyselyUnitOfWork<Database> extends UnitOfWork {
  readonly #work = new AsyncLocalStorage<Work<Database>>();
  readonly #connection: Kysely<Database>;

  constructor(connection: Kysely<Database>) {
    super();

    this.#connection = connection;
  }

  /** Where to run queries: the ongoing transaction or, outside of it, the plain connection. */
  get db(): Kysely<Database> {
    return this.#work.getStore()?.transaction ?? this.#connection;
  }

  /** When called within another run, it joins its transaction. */
  async run<Result>(work: () => Promise<Result>): Promise<Result> {
    if (this.isRunning()) {
      return work();
    }

    return this.#connection.transaction().execute(transaction => {
      const beforeCommit: Work<Database>['beforeCommit'] = [];

      return this.#work.run({ transaction, beforeCommit }, async () => {
        const result = await work();

        for (const task of beforeCommit) {
          await task();
        }

        return result;
      });
    });
  }

  beforeCommit(task: () => Promise<unknown>): void {
    const work = this.#work.getStore();

    if (!work) {
      throw new Error('There is no transaction to wait for');
    }
    work.beforeCommit.push(task);
  }

  isRunning(): boolean {
    return this.#work.getStore() !== undefined;
  }
}
