# Release runbook — Tregtari360
## Deployment gate
- Dedicated Supabase project. Apply all numbered SQL scripts, then grant only runtime privileges in the private schema.
- Configure DATABASE_BACKEND=postgres, DATABASE_URL, PUBLIC_URL, PG_SSL_MODE=verify-full, verified sender/RESEND_API_KEY, REQUIRE_VERIFIED_EMAIL=1, REQUIRE_ADMIN_2FA=1 and ADMIN_2FA_KEY. Protect .env. Synchronize host clock.
- Build with docker compose build; launch with docker compose up -d. Reverse proxy preserves public Host and serves TLS. Health must return {"ok":true,"database":"postgres"}.
- Test registration, verification, password reset, and admin 2FA on the deployed domain. Grant admin using local CLI only.
- Test independent buyer and seller accounts on mobile and desktop: publish, search, photos, buy, wholesale minimums, rental overlap, auction increment/closure, chat, reviews, reports, favorites, disputes, moderation, logout and persistence.
- Install compatible pg_dump/pg_restore. Configure protected PGSERVICE and PGPASSFILE and TLS for backup connection; run bash deploy/backup-postgres.sh. Copy encrypted backups to off-site storage, schedule backups and test restores into a separate database.
- Review logs, load, security and legal requirements for actual operator, support, prohibited goods, refund/dispute handling, rental terms and auction obligations. Do not launch before approval.
## Commercial decisions
Supports direct buyer/seller offline settlement, free/manual admin-promoted listings and admin-reviewed disputes. Does not collect or hold money, charge commissions automatically, calculate shipping or issue refunds. Admin-configured promotion and subscription requests can be recorded and approved after offline settlement; plans record validity and enforce configured listing and import entitlements. Integrate a chosen licensed provider after agreeing on commercial terms and testing webhooks/refunds. No default fee or payment account assumed.
## Rollback
Keep prior image, commit and validated database backup before migration. Do not drop schema or volume during rollback. Rebuild last validated version. Restore data to a separate database and validate before switching URI.

## Production guard and recurring tasks
Set PRODUCTION_LOCKDOWN=1 before public traffic; startup refuses missing PostgreSQL/TLS/email/2FA requirements. Keep login and abuse rate limits at the reverse proxy as well as the application. Backups and health checks have example systemd units under deploy/systemd. Review paths, create dedicated unprivileged service users, protect /etc/t360/backup.env and /etc/t360/health.env, configure PGSERVICE/PGPASSFILE, BACKUP_DIR, T360_HEALTH_URL, off-site encryption/retention and alerts before installing. Timers log failures to systemd; notification delivery and restore drills are separate requirements. See POLICY_DRAFT.md; do not publish without operator review.

Before launch, configure the free-tier and paid plan limits and disclose them to users. Existing active listings are grandfathered when a plan expires; new listings and CSV imports obey the current entitlement. Payments are manually confirmed; no automatic renewal or charge.

## Preflight before public startup
After configuring the dedicated runtime database role and applying every migration, build the image and run `docker compose run --rm --no-deps marketplace npm run preflight`. This read-only check verifies essential environment settings, migrated tables, runtime privileges, TLS and a non-superuser/non-BYPASSRLS role. It does not send email or prove the public reverse proxy is working. Run it again after migrations. A failed preflight blocks release. Cancelled orders always return inventory; if the subscription limit is exhausted, previously sold listings return to paused rather than active. Restocking a sold listing requires capacity.

## Isolated database recovery rehearsal
Never restore into production. Provision a new empty standalone PostgreSQL database named t360_restore_<unique_suffix> with a restricted restore operator, private network, verified TLS and no application traffic. Configure a separate protected pg_service.conf entry and PGPASSFILE for that target. Use a trusted archive (database definitions are executable). Run:

```sh
PGSERVICE=t360_restore PGDATABASE=t360_restore_example T360_RESTORE_CONFIRM=t360_restore_example bash deploy/restore-drill.sh /secure/backups/t360-example.dump
````

The script checks target naming, explicit confirmation, TLS, target emptiness, archive readability, restores in one transaction, verifies required tables and validated foreign keys, and refuses repeat restoration into the same populated database. It never drops a database. Compare expected counts against the backup inventory and run smoke tests in a segregated environment with outbound email disabled and test secrets. CI exercises the actual restore and both refusal guards against a disposable PostgreSQL service. The production recovery exercise, encryption, off-site copy and retention still require operator setup.

## Public acceptance gate
After configuring the reverse proxy and TLS, run `T360_SITE_URL=https://tregtari360.ergys.dev node deploy/acceptance.cjs` from a trusted machine. The check requires the production PostgreSQL backend, verified email configuration, appropriate HTTP security headers, anonymous access controls, protected source/database paths, valid manifest and canonical sitemap. It makes only anonymous GET requests. Passing it is not a full penetration test or evidence that email is delivered, payments are collected, or backups are restored. CI also runs it against its disposable local Docker image.

## Encrypted off-site backup scheduling
The existing daily systemd timer invokes backup-postgres.sh. On the dedicated backup account, install compatible PostgreSQL client tools, GnuPG and rclone. Provision a private storage destination in an approved account, configure a dedicated remote using protected credentials, and import only the independently verified public encryption key. Keep its private key and recovery instructions separately offline. In /etc/t360/backup.env, set T360_OFFSITE_ENABLED=1, T360_BACKUP_REMOTE to the dedicated remote:path, and T360_BACKUP_RECIPIENT_FINGERPRINT to the full verified public-key fingerprint. Ensure GNUPGHOME and RCLONE_CONFIG are accessible only to the dedicated account. The scheduled process retains the local dump, encrypts before upload, uses a unique immutable remote filename and compares the downloaded ciphertext byte-for-byte. Never share the private key with the VPS. Use a separate authorized restore machine for decryption and rehearsals. If transfer fails, the timer reports failure and the original local archive remains. Do not overwrite an existing remote object; retry with a new verified dump. Configure alerts, storage quotas and operator-approved local/off-site retention separately. No remote has been configured, no storage has been purchased, and live encryption/transfer and decryption recovery remain to be verified.
