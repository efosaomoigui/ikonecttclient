# Database profiles

Two database profiles are implemented behind the existing APIs:

| Profile | Scope |
| --- | --- |
| PostgreSQL | Existing full implementation and original financial safeguards; retained for future upgrades. |
| MariaDB | Staff authentication/permissions, enquiries, customer records, support, knowledge, assistant settings, notifications and promotions. Local financial operations are disabled. |

Client plans/coverage remain authoritative in client-catalogue mode. My Ikonectt continues to use the official portal. SQLite and arbitrary database engines are not implemented.

## Adapter and schema layout

- `backend/prisma/schema.prisma` and its migrations remain the PostgreSQL source/history.
- `backend/prisma/mariadb/schema.prisma` and its own migrations implement MariaDB. `scripts/mariadb-schema.cjs --check` detects common-model drift. Never replay PostgreSQL migrations against MariaDB.
- `core/storage/ports.ts` defines SQL execution, closed row-lock targets and transaction interfaces without NestJS/ORM types.
- `core/storage/sql.ts` implements bound SQL for both engines. MariaDB outbox claims use UTC and an ordering index with `SKIP LOCKED`; this host's system timezone is not UTC.
- `core/storage/client.ts` constructs the appropriate generated client and normalises known errors. `core/database.ts` preserves the existing service facade. Services still use Prisma model signatures; every database cannot be substituted automatically.
- Roles, plan features, coverage aliases and knowledge keywords use JSON lists on MariaDB. Existing API arrays and permission-filter semantics are preserved. UUIDs use consistent `CHAR(36)` keys. Identifiers retain binary collation; enquiry search is explicitly case-insensitive. Operational text, encrypted payloads and promotion artwork retain suitable capacity.

Serializable mutations, repeatable-read reports and bounded conflict retries remain. Retry callbacks must contain database work only, never external provider side effects.

## MariaDB delivery configuration

```dotenv
DATABASE_PROVIDER=mariadb
DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/DEDICATED_DATABASE?connection_limit=5
LOCAL_FINANCIAL_OPERATIONS=disabled
WALLET_AUTHORITY=client
CUSTOMER_PORTAL_ENABLED=false
```

See `backend/.env.mariadb.example` for the remaining settings. Actual credentials stay in protected environment files.

Financial writes receive an explicit unavailable response. The adapter rejects financial model mutations, and database triggers independently reject inserts, updates and deletes on those tables, including nested/raw writes. The tables remain for compatibility. Audit records remain append-only; non-financial workflows continue normally.

Financial equivalence is deferred at the user's request. Do not enable it by removing a flag or trigger. Future financial support requires verified ledger, settlement, renewal, immutable-history and reconciliation guarantees. The existing PostgreSQL implementation is preserved.

## Build and verification commands

From `backend/`, run `npm ci`, `npm run db:generate`, `npm run check`, then `npm run build`. With the protected target environment loaded, use `npm run db:migrate:mariadb`. `db:migrate` selects the configured provider. Provider commands validate the URL scheme and MariaDB's non-financial configuration. Never reset a production database.

Generated clients are specific to engine/platform. On Windows, stop processes using a client before regenerating its locked DLL. PostgreSQL generation remains available through `db:generate`.

On the cPanel host, both OpenSSL 1.0 and 1.1 libraries are installed. Prisma's automatic detection can select 1.0 even though the deployed MariaDB client was generated for 1.1. The protected server `runtime.env` therefore sets `PRISMA_QUERY_ENGINE_LIBRARY` to the absolute path of the installed, verified `generated/mariadb/libquery_engine-debian-openssl-1.1.x.so.node`. Preserve this setting during releases and revalidate it when regenerating the client or upgrading the host. The cron supervisor also supplies an explicit runtime PATH. After a restart, verify database health and the public plans endpoint; a running process alone is insufficient.

`npm test` uses the dedicated PostgreSQL test environment and skips the MariaDB-only suite. `npm run test:mariadb` uses ignored `.env.test.mariadb.local` and requires an isolated `_test` database. Run it close to the database: a slow SSH tunnel can exceed Prisma's normal five-second interactive transaction timeout. Hosted native tests do not increase production timeouts.

`npm run db:readiness` inventories implemented capabilities and future financial work without connecting. It does not certify a particular deployment's credentials, migrations or TLS.

## Existing-record transfer

`scripts/nonfinancial-transfer.ts export PROTECTED_FILE.json` exports an atomic PostgreSQL snapshot. The corresponding `import` command, with MariaDB environment loaded, requires an empty target and preserves IDs, current password hashes, flags, content and audit history. Run with `node --require ts-node/register/transpile-only`. Files contain private records and must remain outside Git.

The completion marker and imported rows commit together; rerunning the same verified manifest does not overwrite records or credentials. Sessions, reset tokens, notification payloads and financial data are not transferred. Local model credentials are cleared because encryption keys differ; published knowledge guidance and WhatsApp settings remain available. Keep the PostgreSQL source/backup for future financial migration.

## Verified hosted state: 30 November 2026

- PostgreSQL suite: 100 passed, one MariaDB-only suite skipped.
- Native MariaDB 11.4.13 suite: 12 checks passed, including login, permissions/last-admin protection, enquiries, support/outbox, knowledge, plan/coverage lists, concurrent claims, promotions, financial disablement, immutable audit, rollback and application restart.
- TypeScript checks/build and unchanged contract parity passed: v1.7.0, 92 paths, 114 operations.
- Dedicated hosted application database: `m4d13q5r8j39_ikapp`; isolated QA database: `m4d13q5r8j39_ikapp_test`. Existing client/CRM databases were not modified.
- Imported records preserve the existing administrator/password hash, one enquiry, approved knowledge and audit history. No QA staff/customer/financial fixtures were imported into the application database.
- Backend-only build and migrations installed under `~/ikonectt-backend/app/backend`; protected source/configuration rollback copies are under `~/ikonectt-backend/shared`.
- The MariaDB backend is started privately on server loopback for SSH verification. Public Passenger remains stopped: `api.ikonectt.com` lacks a matching HTTPS certificate and this account rejects AutoSSL as unavailable. This is separate from database compatibility. Do not direct browsers to insecure HTTP.
- The public website was not deployed or changed by this database task.

References: [Prisma MySQL/MariaDB connector](https://www.prisma.io/docs/orm/v6/overview/databases/mysql), [provider-specific migrations](https://www.prisma.io/docs/orm/v6/prisma-migrate/understanding-prisma-migrate/limitations-and-known-issues), [MariaDB row locking](https://mariadb.com/docs/server/reference/sql-statements/data-manipulation/selecting-data/for-update).

Hosted loopback reads returned HTTP 200 for health, plans (7), coverage (84), published knowledge (20) and contact settings. Administrator email/password-hash preservation and the existing website entry-file hashes were verified. The local development API was restarted and its health check passed.

## Website follow-up

The client-feedback release adds an HTTPS same-origin bridge on the main domain, so the separate API subdomain certificate is no longer required for the website. See [client feedback release](CLIENT-FEEDBACK-RELEASE.md) for current routing, SMTP restrictions and verification results.
