// Read-only inventory. This command never connects, migrates, or prints a connection string.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
require('dotenv').config({path:path.join(root,'.env'),quiet:true});
const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8');
const models = [...schema.matchAll(/model\s+(\w+)\s*\{([\s\S]*?)\n\}/g)];
const fields = pattern => models.flatMap(([, model, body]) => body.split('\n').filter(line => pattern.test(line)).map(line => ({ model, field: line.trim().split(/\s+/)[0] })));
const migrations = fs.readdirSync(path.join(root, 'prisma/migrations')).filter(name => fs.existsSync(path.join(root, 'prisma/migrations', name, 'migration.sql')));
const deferredConstraints = migrations.flatMap(migration => {
  const sql = fs.readFileSync(path.join(root, 'prisma/migrations', migration, 'migration.sql'), 'utf8');
  return [...sql.matchAll(/CREATE CONSTRAINT TRIGGER\s+"?(\w+)"?/gi)].map(([, name]) => ({ migration, name }));
});
const report = {
  activeEngine: process.env.DATABASE_PROVIDER || 'postgresql',
  alternative: 'mariadb',
  alternativeReady: true,
  supportedProfile: 'nonfinancial',
  localFinancialOperations: 'disabled on MariaDB',
  requiredEnvironment: {DATABASE_PROVIDER:'mariadb',LOCAL_FINANCIAL_OPERATIONS:'disabled',WALLET_AUTHORITY:'client'},
  productionActivationRequires: ['A separate migrated MariaDB database and explicit runtime configuration','A valid HTTPS certificate on the public API hostname'],
  sqlBoundaryImplemented: ['row locking', 'notification claim with SKIP LOCKED', 'transaction and snapshot interfaces'],
  schemaPort: {jsonListFields:fields(/\b(?:String|StaffRole)\[\]/),uuidColumnCount:fields(/@db\.Uuid/).length,caseSensitiveIdentifiers:true,caseInsensitiveLeadSearch:true},
  futureFinancialPort: {
    deferredConstraints,
    remaining: [
      'Replace the financial write-disable triggers with verified financial integrity equivalents before enabling money operations.',
      'Run the complete workflow and concurrent financial integrity suite against an isolated MariaDB database.',
      'Reconcile any future financial data transfer before enabling its financial profile.',
    ],
  },
};
process.stdout.write(JSON.stringify(report, null, 2) + '\n');
