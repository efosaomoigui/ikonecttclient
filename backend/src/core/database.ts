import { Global, Injectable, Module, OnModuleDestroy, OnModuleInit, ConflictException } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { Config } from './config';
import { RowLock, SqlExecutor, TransactionPort } from './storage/ports';
import { DialectStorageOperations, MariaDbDialect, PostgresDialect } from './storage/sql';
import { ConcurrentStorageUpdate, StorageTransactions } from './storage/transactions';
import { createStorageClient } from './storage/client';

export type Tx = Prisma.TransactionClient;
@Injectable()
export class Database implements OnModuleInit, OnModuleDestroy, TransactionPort<Tx> {
  private readonly client: PrismaClient;
  private readonly operations: DialectStorageOperations;
  private readonly engine: 'postgresql'|'mariadb';
  private readonly transactions = new StorageTransactions<Tx>({
    run: (work, isolationLevel) => this.client.$transaction(work, { isolationLevel }),
    retryable: error => error instanceof Prisma.PrismaClientKnownRequestError &&
      (error.code === 'P2034' || (error.code === 'P2010' && ['40001', '40P01', '1213', '1205'].includes(String(error.meta?.code)))),
  });
  constructor(config: Config) {
    this.engine = config.values.DATABASE_PROVIDER;
    this.client = createStorageClient(config.values.DATABASE_URL, this.engine, config.values.LOCAL_FINANCIAL_OPERATIONS === 'enabled');
    this.operations = new DialectStorageOperations(this.engine === 'mariadb' ? new MariaDbDialect() : new PostgresDialect());
    return new Proxy(this, {get: (target, key, receiver) => {
      if (Reflect.has(target, key)) return Reflect.get(target, key, receiver);
      return Reflect.get(this.client, key);
    }});
  }
  async onModuleInit() { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
  async mutate<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    try { return await this.serializable(fn); }
    catch (error) {
      if (error instanceof ConcurrentStorageUpdate) throw new ConflictException(error.message);
      throw error;
    }
  }
  serializable<T>(work: (tx: Tx) => Promise<T>): Promise<T> { return this.transactions.serializable(work); }
  snapshot<T>(work: (tx: Tx) => Promise<T>): Promise<T> { return this.transactions.snapshot(work); }
  private executor(tx: Tx): SqlExecutor {
    // Statement text is built by the closed dialect; all caller values remain bound parameters.
    return { query: statement => tx.$queryRawUnsafe(statement.text, ...statement.values) };
  }
  lock(tx: Tx, target: RowLock) { return this.operations.lock(this.executor(tx), target); }
  nextNotification(tx: Tx) { return this.operations.nextNotification(this.executor(tx)); }
  async ping() { await this.$queryRaw`SELECT 1`; }
  /** JSON-backed roles on MariaDB retain the same permission semantics as PostgreSQL arrays. */
  roleFilter(roles: string[]): Prisma.UserWhereInput {
    return this.engine === 'postgresql' ? {roles:{hasSome:roles as any}} :
      {OR:roles.map(role => ({roles:{array_contains:role}}))} as unknown as Prisma.UserWhereInput;
  }
  insensitiveContains(value: string) { return this.engine === 'postgresql' ? {contains:value,mode:'insensitive' as const} : {contains:value}; }
}
// Existing application services keep their model signatures; provider conversion is confined here.
export interface Database extends PrismaClient {}
export function audit(tx: Tx, actorId: string | null, action: string, entityType: string, entityId: string, metadata: Prisma.InputJsonObject = {}) {
  return tx.auditLog.create({ data: { actorId, action, entityType, entityId, metadata } });
}
@Global()
@Module({ providers: [Database], exports: [Database] })
export class DatabaseModule {}
