import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import {
  type CompiledQuery,
  type DatabaseConnection,
  DummyDriver,
  Kysely,
  PostgresAdapter,
  PostgresIntrospector,
  PostgresQueryCompiler,
  sql,
} from 'kysely';

import { KyselyUnitOfWork } from './kysely-unit-of-work';

/** Writes down what each connection is asked to do. */
class SpyDriver extends DummyDriver {
  readonly log: string[] = [];
  #connections = 0;

  override async acquireConnection(): Promise<DatabaseConnection> {
    const id = ++this.#connections;

    return {
      executeQuery: async (query: CompiledQuery) => {
        await setImmediate();
        this.log.push(`${id}: ${query.sql}`);
        return { rows: [] };
      },
      async *streamQuery() {},
    };
  }

  override async beginTransaction() {
    this.log.push(`${this.#connections}: begin`);
  }

  override async commitTransaction() {
    this.log.push('commit');
  }

  override async rollbackTransaction() {
    this.log.push('rollback');
  }
}

function setUp() {
  const driver = new SpyDriver();
  const connection = new Kysely<object>({
    dialect: {
      createAdapter: () => new PostgresAdapter(),
      createDriver: () => driver,
      createIntrospector: db => new PostgresIntrospector(db),
      createQueryCompiler: () => new PostgresQueryCompiler(),
    },
  });
  const uow = new KyselyUnitOfWork(connection);

  return {
    uow,
    connection,
    log: driver.log,
    query: (name: string) => sql.raw(name).execute(uow.db),
  };
}

describe('KyselyUnitOfWork', () => {
  test('runs all the queries in a transaction and commits it', async () => {
    const { uow, log, query } = setUp();

    const result = await uow.run(async () => {
      await query('a');
      await query('b');
      return 'done';
    });

    assert.equal(result, 'done');
    assert.deepEqual(log, ['1: begin', '1: a', '1: b', 'commit']);
  });

  test('rolls back when the work fails', async () => {
    const { uow, log, query } = setUp();

    await assert.rejects(
      uow.run(async () => {
        await query('a');
        throw new Error('work failed');
      }),
      { message: 'work failed' },
    );

    assert.deepEqual(log, ['1: begin', '1: a', 'rollback']);
  });

  test('uses the plain connection outside of the work', async () => {
    const { uow, connection, log, query } = setUp();
    assert.equal(uow.db, connection);
    assert.ok(!uow.isRunning());

    await uow.run(async () => {
      assert.notEqual(uow.db, connection);
      assert.ok(uow.isRunning());
    });

    assert.equal(uow.db, connection);
    assert.ok(!uow.isRunning());

    await query('a');
    assert.deepEqual(log, ['1: begin', 'commit', '2: a']);
  });

  test('joins the ongoing transaction when nested', async () => {
    const { uow, log, query } = setUp();

    await uow.run(async () => {
      await query('a');
      await uow.run(() => query('b'));
      await query('c');
    });

    assert.deepEqual(log, ['1: begin', '1: a', '1: b', '1: c', 'commit']);
  });

  test('runs what was left for the end, once, before committing', async () => {
    const { uow, log, query } = setUp();

    await uow.run(async () => {
      uow.beforeCommit(() => query('last'));
      await uow.run(() => query('a'));
      await query('b');
    });

    assert.deepEqual(log, ['1: begin', '1: a', '1: b', '1: last', 'commit']);
  });

  test('rolls back when what was left for the end fails', async () => {
    const { uow, log } = setUp();

    await assert.rejects(
      uow.run(async () => {
        uow.beforeCommit(() => Promise.reject(new Error('end failed')));
      }),
      { message: 'end failed' },
    );

    assert.deepEqual(log, ['1: begin', 'rollback']);
    assert.throws(() => uow.beforeCommit(async () => {}), /no transaction/);
  });

  test('keeps simultaneous works apart', async () => {
    const { uow } = setUp();
    const work = () =>
      uow.run(async () => {
        const before = uow.db;
        await setImmediate();
        assert.equal(uow.db, before);
        return before;
      });

    const [first, second] = await Promise.all([work(), work()]);

    assert.notEqual(first, second);
  });
});
