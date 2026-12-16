import { AsyncLocalStorage } from 'node:async_hooks';
import type { Kysely, Transaction } from 'kysely';

import { UnitOfWork } from '@owned/domain-driven-design-application';

export class KyselyUnitOfWork<Database> extends UnitOfWork {
  readonly #transaction = new AsyncLocalStorage<Transaction<Database>>();
  readonly #connection: Kysely<Database>;

  constructor(connection: Kysely<Database>) {
    super();

    this.#connection = connection;
  }

  /** Where to run queries: the ongoing transaction or, outside of it, the plain connection. */
  get db(): Kysely<Database> {
    return this.#transaction.getStore() ?? this.#connection;
  }

  /** When called within another run, it joins its transaction. */
  async run<Result>(work: () => Promise<Result>): Promise<Result> {
    if (this.isRunning()) {
      return work();
    }

    return this.#connection
      .transaction()
      .execute(transaction => this.#transaction.run(transaction, work));
  }

  isRunning(): boolean {
    return this.#transaction.getStore() !== undefined;
  }
}
