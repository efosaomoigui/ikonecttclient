const {spawnSync} = require('node:child_process');
const path = require('node:path');
require('dotenv').config({quiet:true});
const [command, requested] = process.argv.slice(2);
const engine = requested || process.env.DATABASE_PROVIDER || 'postgresql';
if (!['postgresql','mariadb'].includes(engine) || !['generate','migrate'].includes(command)) throw Error('Use generate|migrate postgresql|mariadb');
if (command === 'migrate') {
  const url = new URL(process.env.DATABASE_URL || '');
  if (engine === 'mariadb' && (url.protocol !== 'mysql:' || process.env.LOCAL_FINANCIAL_OPERATIONS !== 'disabled' || process.env.WALLET_AUTHORITY !== 'client')) throw Error('MariaDB migrations require its explicit non-financial configuration');
  if (engine === 'postgresql' && !['postgresql:','postgres:'].includes(url.protocol)) throw Error('PostgreSQL migrations require a PostgreSQL URL');
}
const schema = engine === 'mariadb' ? 'prisma/mariadb/schema.prisma' : 'prisma/schema.prisma';
const result = spawnSync(process.execPath,[path.join(__dirname,'../node_modules/prisma/build/index.js'),...(command === 'generate' ? ['generate'] : ['migrate','deploy']),'--schema',schema],{cwd:path.join(__dirname,'..'),stdio:'inherit',windowsHide:true});
process.exitCode = result.status === null ? 1 : result.status;
