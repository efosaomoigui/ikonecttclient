/** Storage operations whose SQL differs between engines. No ORM or HTTP types here. */
export interface Statement {
  readonly text: string;
  readonly values: readonly unknown[];
}

export interface SqlExecutor {
  query<Row extends object>(statement: Statement): Promise<Row[]>;
}

// Keep identifiers closed: callers supply values, never arbitrary SQL identifiers.
export type RowLock =
  | { table: 'User' | 'Subscription' | 'SettlementPayment'; column: 'id'; value: string }
  | { table: 'Wallet'; column: 'id' | 'customerId'; value: string }
  | { table: 'AssistantSettings'; column: 'id'; value: 'main' };

export interface SqlDialect {
  readonly engine: 'postgresql' | 'mariadb';
  lock(target: RowLock): Statement;
  nextNotification(): Statement;
}

export interface StorageOperations {
  lock(executor: SqlExecutor, target: RowLock): Promise<void>;
  nextNotification(executor: SqlExecutor): Promise<string | null>;
}

export interface TransactionPort<Transaction> {
  serializable<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
  snapshot<T>(work: (transaction: Transaction) => Promise<T>): Promise<T>;
}
