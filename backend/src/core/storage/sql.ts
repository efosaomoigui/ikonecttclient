import { RowLock, SqlDialect, SqlExecutor, Statement, StorageOperations } from './ports';

function checkedTarget(target: RowLock) {
  const columns: Record<string, readonly string[]> = {
    User: ['id'], Subscription: ['id'], SettlementPayment: ['id'],
    Wallet: ['id', 'customerId'], AssistantSettings: ['id'],
  };
  if (!Object.hasOwn(columns, target.table) || !columns[target.table].includes(target.column)) {
    throw new Error('Unsupported row lock');
  }
  if (target.table === 'AssistantSettings' && target.value !== 'main') throw new Error('Unsupported settings row');
  return target;
}

export class PostgresDialect implements SqlDialect {
  readonly engine = 'postgresql';
  lock(input: RowLock): Statement {
    const target = checkedTarget(input);
    return {
      text: `SELECT "id" FROM "${target.table}" WHERE "${target.column}" = $1${target.table === 'AssistantSettings' ? '' : '::uuid'} FOR UPDATE`,
      values: [target.value],
    };
  }
  nextNotification(): Statement {
    return {
      text: 'SELECT "id" FROM "Notification" WHERE "status" = \'QUEUED\' AND "availableAt" <= CURRENT_TIMESTAMP AND ("leaseUntil" IS NULL OR "leaseUntil" < CURRENT_TIMESTAMP) ORDER BY "createdAt", "id" LIMIT 1 FOR UPDATE SKIP LOCKED',
      values: [],
    };
  }
}

/** MariaDB SQL boundary only; enabling the whole application also requires its schema and integrity migrations. */
export class MariaDbDialect implements SqlDialect {
  readonly engine = 'mariadb';
  lock(input: RowLock): Statement {
    const target = checkedTarget(input);
    return {
      text: `SELECT \`id\` FROM \`${target.table}\` WHERE \`${target.column}\` = ? FOR UPDATE`,
      values: [target.value],
    };
  }
  nextNotification(): Statement {
    return {
      text: 'SELECT `id` FROM `Notification` FORCE INDEX (`Notification_claim_order_idx`) WHERE `status` = \'QUEUED\' AND `availableAt` <= UTC_TIMESTAMP(3) AND (`leaseUntil` IS NULL OR `leaseUntil` < UTC_TIMESTAMP(3)) ORDER BY `createdAt`, `id` LIMIT 1 FOR UPDATE SKIP LOCKED',
      values: [],
    };
  }
}

export class DialectStorageOperations implements StorageOperations {
  constructor(private readonly dialect: SqlDialect) {}
  async lock(executor: SqlExecutor, target: RowLock): Promise<void> {
    await executor.query(this.dialect.lock(target));
  }
  async nextNotification(executor: SqlExecutor): Promise<string | null> {
    const rows = await executor.query<{ id: string }>(this.dialect.nextNotification());
    return rows[0]?.id ?? null;
  }
}
