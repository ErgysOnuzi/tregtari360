#!/usr/bin/env bash
# Restore a trusted T360 archive into a NEW isolated database. Never use a live database.
set -euo pipefail
umask 077
: "${PGDATABASE:?Set PGDATABASE to the isolated t360_restore_* database name}"
: "${T360_RESTORE_CONFIRM:?Set T360_RESTORE_CONFIRM to the same isolated database name}"
[[ "$PGDATABASE" =~ ^t360_restore_[a-z0-9_]+$ && "$PGDATABASE" == "$T360_RESTORE_CONFIRM" ]] || { echo "Refusing non-isolated restore target" >&2; exit 1; }
[[ $# == 1 && -f "$1" && -r "$1" ]] || { echo "Usage: bash deploy/restore-drill.sh trusted-backup.dump" >&2; exit 1; }
archive="$1"
if [[ "${T360_RESTORE_LOCAL_TEST:-0}" == 1 ]]; then
  [[ "$PGDATABASE" == t360_restore_ci && -z "${PGSERVICE:-}" && ( -z "${PGHOST:-}" || "${PGHOST:-}" == /var/run/postgresql ) && -z "${PGHOSTADDR:-}" ]] || { echo "Local test mode is restricted to the CI socket" >&2; exit 1; }
  export PGSSLMODE=disable
else
  : "${PGSERVICE:?Set protected PGSERVICE for the isolated restore server}"
  export PGSSLMODE=verify-full
fi
query() { psql -X -qAt -v ON_ERROR_STOP=1 --dbname="$PGDATABASE" -c "$1"; }
[[ "$(query 'SELECT current_database()')" == "$PGDATABASE" ]] || { echo "Unexpected database" >&2; exit 1; }
if [[ "${T360_RESTORE_LOCAL_TEST:-0}" != 1 ]]; then
  [[ "$(query 'SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()')" == t ]] || { echo "Encrypted connection required" >&2; exit 1; }
fi
# Refuse any pre-existing application objects, including objects in public.
[[ "$(query "SELECT COUNT(*) FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname NOT LIKE 'pg_%'")" == 0 ]] || { echo "Target already has a non-system schema" >&2; exit 1; }
[[ "$(query "SELECT COUNT(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public'")" == 0 ]] || { echo "Target public schema is not empty" >&2; exit 1; }
[[ "$(query "SELECT COUNT(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'")" == 0 ]] || { echo "Target public functions already exist" >&2; exit 1; }
pg_restore --list "$archive" >/dev/null
# Trusted archives only: the dump contains executable database definitions.
# No --clean, no --create, no owner or ACL restoration.
pg_restore --exit-on-error --single-transaction --no-owner --no-privileges --dbname="$PGDATABASE" "$archive"
for table in users sessions listings orders bids; do
  [[ "$(query "SELECT to_regclass('t360_private.$table') IS NOT NULL")" == t ]] || { echo "Missing restored table: $table" >&2; exit 1; }
done
[[ "$(query "SELECT COUNT(*) FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace WHERE n.nspname='t360_private' AND c.contype='f' AND NOT c.convalidated")" == 0 ]] || { echo "Unvalidated restored foreign keys" >&2; exit 1; }
echo "Restore drill passed: $PGDATABASE (schema and foreign keys checked)."
echo "Keep isolated; compare expected data counts and test application access separately. No database was deleted."
