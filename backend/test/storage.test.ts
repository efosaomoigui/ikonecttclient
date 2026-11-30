import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DialectStorageOperations, MariaDbDialect, PostgresDialect } from '../src/core/storage/sql';
import { RowLock, SqlExecutor, Statement } from '../src/core/storage/ports';
import { ConcurrentStorageUpdate, Isolation, StorageTransactions } from '../src/core/storage/transactions';

test('SQL boundaries keep customer input in parameters and reject unknown identifiers', () => {
  for (const dialect of [new PostgresDialect(), new MariaDbDialect()]) {
    const value = "x'; DROP TABLE User; --";
    const statement = dialect.lock({ table: 'User', column: 'id', value });
    assert.ok(!statement.text.includes(value));
    assert.deepEqual(statement.values, [value]);
    assert.throws(() => dialect.lock({ table: 'User; DROP TABLE User', column: 'id', value } as unknown as RowLock));
    assert.throws(() => dialect.lock({ table: 'Wallet', column: 'postedMinor', value } as unknown as RowLock));
    assert.throws(() => dialect.lock({ table: '__proto__', column: 'id', value } as unknown as RowLock));
    assert.throws(() => dialect.lock({ table: 'AssistantSettings', column: 'id', value: 'other' } as unknown as RowLock));
  }
  assert.match(new PostgresDialect().lock({ table: 'Wallet', column: 'id', value: 'id' }).text, /\$1::uuid/);
  assert.match(new MariaDbDialect().lock({ table: 'Wallet', column: 'id', value: 'id' }).text, /= \? FOR UPDATE$/);
  assert.doesNotMatch(new PostgresDialect().lock({ table: 'AssistantSettings', column: 'id', value: 'main' }).text, /::uuid/);
});

test('outbox claim only selects due, unleased jobs and preserves skip-locked concurrency', async () => {
  for (const dialect of [new PostgresDialect(), new MariaDbDialect()]) {
    const statements: Statement[] = [];
    let response: object[] = [];
    const executor: SqlExecutor = { query: async <Row extends object>(statement: Statement) => {
      statements.push(statement); return response as Row[];
    } };
    const operations = new DialectStorageOperations(dialect);
    assert.equal(await operations.nextNotification(executor), null);
    response = [{ id: 'job-1' }];
    assert.equal(await operations.nextNotification(executor), 'job-1');
    assert.match(statements[0].text, /QUEUED/);
    assert.match(statements[0].text, /leaseUntil.*IS NULL OR/s);
    assert.match(statements[0].text, /LIMIT 1 FOR UPDATE SKIP LOCKED$/);
    await operations.lock(executor, { table: 'Subscription', column: 'id', value: 'subscription-1' });
    assert.deepEqual(statements[2].values, ['subscription-1']);
  }
});

test('serialization conflicts retry the complete transaction and preserve isolation', async () => {
  const conflict = new Error('serialization conflict');
  const seen: Isolation[] = [];
  let attempts = 0;
  const transactions = new StorageTransactions<number>({
    run: async (work, isolation) => {
      seen.push(isolation);
      const result = await work(++attempts);
      if (attempts < 3) throw conflict;
      return result;
    },
    retryable: error => error === conflict,
  });
  const work: number[] = [];
  assert.equal(await transactions.serializable(async tx => { work.push(tx); return tx; }), 3);
  assert.deepEqual(work, [1, 2, 3]);
  assert.deepEqual(seen, ['Serializable', 'Serializable', 'Serializable']);
  assert.equal(await transactions.snapshot(async tx => tx), 4);
  assert.equal(seen[3], 'RepeatableRead');
});

test('permanent failures are never retried and exhaustion is bounded', async () => {
  for (const retryable of [false, true]) {
    let calls = 0;
    const original = new Error('constraint violation');
    const transactions = new StorageTransactions<never>({
      run: async () => { calls++; throw original; }, retryable: () => retryable,
    });
    await assert.rejects(transactions.serializable(async tx => tx), error => retryable ? error instanceof ConcurrentStorageUpdate : error === original);
    assert.equal(calls, retryable ? 3 : 1);
  }
});
