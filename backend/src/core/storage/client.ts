import { Prisma, PrismaClient } from '@prisma/client';
import { ServiceUnavailableException } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const financialModels = new Set(['order','payment','subscription','provisioningRequest','wallet','paymentReference','walletTopUp','walletRenewal','walletEntry','settlementPayment','settlementEvent']);
const readOperations = new Set(['findUnique','findUniqueOrThrow','findFirst','findFirstOrThrow','findMany','count','aggregate','groupBy']);

function generatedClient() {
  let directory = __dirname;
  for (let depth = 0; depth < 9; depth++, directory = dirname(directory)) {
    const entry = join(directory, 'generated/mariadb');
    if (existsSync(join(entry, 'index.js'))) return require(entry);
  }
  throw new Error('Generate the MariaDB client with npm run db:generate:mariadb');
}

/** Retain existing service types at the adapter boundary, normalising engine differences here. */
export function createStorageClient(url: string, engine: 'postgresql'|'mariadb', financialEnabled: boolean): PrismaClient {
  const Client = engine === 'postgresql' ? PrismaClient : generatedClient().PrismaClient;
  const raw = new Client({datasources:{db:{url}}});
  const rethrow = (error: any): never => {
    if (engine === 'mariadb' && error?.name === 'PrismaClientKnownRequestError' && !(error instanceof Prisma.PrismaClientKnownRequestError)) {
      throw new Prisma.PrismaClientKnownRequestError(error.message, {code:error.code,clientVersion:error.clientVersion,meta:error.meta});
    }
    throw error;
  };
  const wrap = (client: any): any => new Proxy(client, {
    get(target, key) {
      if (key === '$transaction') return (work: any, options: any) => {
        if (typeof work !== 'function') throw new Error('Use callback transactions through the storage boundary');
        return target.$transaction((tx: any) => work(wrap(tx)), options).catch(rethrow);
      };
      const value = Reflect.get(target, key);
      if (typeof key === 'string' && key[0] !== '$' && value && typeof value === 'object' && typeof value.findMany === 'function') {
        return new Proxy(value, { get(delegate, operation) {
          const method = Reflect.get(delegate, operation);
          if (typeof method !== 'function') return method;
          return async (...args: any[]) => {
            if (!financialEnabled && financialModels.has(key) && !readOperations.has(String(operation))) {
              throw new ServiceUnavailableException('Local financial operations are not enabled for this deployment');
            }
            try { return await method.apply(delegate, args); }
            catch (error: any) { return rethrow(error); }
          };
        }});
      }
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  return wrap(raw);
}
