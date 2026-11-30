import { TransactionPort } from './ports';

export type Isolation = 'Serializable' | 'RepeatableRead';
export interface TransactionDriver<Transaction> {
  run<T>(work: (transaction: Transaction) => Promise<T>, isolation: Isolation): Promise<T>;
  retryable(error: unknown): boolean;
}

export class ConcurrentStorageUpdate extends Error {
  constructor() { super('Concurrent update; retry the request'); }
}

/** Retry the complete database transaction only, never an individual statement. */
export class StorageTransactions<Transaction> implements TransactionPort<Transaction> {
  constructor(private readonly driver: TransactionDriver<Transaction>) {}
  async serializable<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    for (let attempt = 0; attempt < 3; attempt++) {
      try { return await this.driver.run(work, 'Serializable'); }
      catch (error) { if (!this.driver.retryable(error)) throw error; }
    }
    throw new ConcurrentStorageUpdate();
  }
  snapshot<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
    return this.driver.run(work, 'RepeatableRead');
  }
}
