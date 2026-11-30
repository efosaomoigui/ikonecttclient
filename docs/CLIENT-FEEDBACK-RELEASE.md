# Client feedback corrections — 30 November 2026

The existing Vercel review returned `CLIENT_CATALOGUE_NOT_CONFIGURED` for both plans and coverage. Its private API key had been saved locally, not configured in Vercel. This also left installation plan selectors empty. The same-origin Vercel bridge now uses the canonical hosted backend for the existing review project, keeping the private CRM key on the hosting server. Configured origins still override this default.

## Website and data

- Residential/business plans, details and installation selectors continue using the client catalogue API. No static price or coverage substitute was added.
- Coverage labels are formatted for presentation in chat suggestions, selected results and the coverage page. Original names/IDs remain unchanged in API data. Known acronyms and Roman phases retain their intended case.
- Approved installation knowledge now states that installation is free and includes one month of free service. Equipment remains iKonectt property and may be retrieved upon service termination. The two approved database articles are updated by `scripts/publish-installation-policy.ts`; the UI continues reading published knowledge.
- Fault reports use the existing enquiry endpoint and `FAULT` management category. Customers receive a plain-language acknowledgement. References remain internal to Admin, API records and staff notifications; UUIDs and technical diagnostics are not displayed in customer confirmations.

## Email

Authenticated, certificate-verified SMTP uses the cPanel configuration. Website notices are addressed **To enquiries@ikonectt.com, CC customercare@ikonectt.com**, with the customer's validated email as Reply-To. Mailbox and SMTP passwords remain in protected server files, outside Git and the website.

The report, audit event and encrypted notification commit together. Sending is performed separately by the durable outbox worker. Duplicate submission references do not enqueue duplicate messages. Failed delivery does not undo an accepted enquiry. SMTP does not guarantee exactly-once delivery: ambiguous DATA outcomes, partial recipient acceptance and expired in-flight leases require review rather than blind resend. The current SMTP template is limited to website enquiry/fault alerts; unrelated account-message templates are not silently activated.

**Observed hosting dependency:** cPanel SMTP authentication succeeds, but its relay rejects the sender with SMTP 550, stating that `ikonectt.com` is not allowed in header From. The domain's MX points to Microsoft 365. No MX records were changed. The cPanel mailboxes were created as authorised, but incoming mail still follows Microsoft 365; recipient mailboxes/aliases must exist there unless the client separately plans an email migration. Hosting support must permit the authenticated sender, or the client must provide an approved Microsoft 365 sending integration. Do not claim mail delivery is operational until a real test succeeds.

## Hosting

`backend/deploy/cpanel/api-proxy.php` forwards only bounded JSON API requests to the private loopback backend. It contains no credentials. The website can use its existing HTTPS certificate without relying on the separate API subdomain's certificate. Authorization is preserved, and forwarded client IPs come from the web server rather than client-supplied headers.

`publish-site.py` verifies the release manifest and installs the static site in an owned `ikonectt-site` folder. Explicit routing serves the approved Option E and live Admin. The legacy CMS and its assets remain intact; `.htaccess` and previous owned releases are retained for rollback. No alternate design-selection landing page is introduced.

Account cron jobs supervise the private backend and invoke the bounded notification worker under separate locks. Existing scheduled jobs are preserved.

## Verification

- Frontend suite: 245 passed.
- PostgreSQL backend suite: 102 passed; MariaDB-only test skipped in that run.
- Native MariaDB suite: 13 checks passed, including an actual fault submission, one encrypted notification under replay, worker processing with a test transport, and application restart.
- Browser checks loaded residential/business plans and installation choices, confirmed the new policy, exercised coverage selection and normalised names, and checked mobile overflow. The fault browser UI used an intercepted acknowledgement; real persistence was verified separately in MariaDB.
- Live HTTPS API reads returned seven plans and working area search. No test customer/fault records were added to the production database for these browser tests.

Public email remains subject to the hosting/Microsoft 365 dependency above. All request records remain available in Admin independently of email delivery.
