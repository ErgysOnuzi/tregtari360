#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${BACKUP_DIR:?Set protected BACKUP_DIR}"
: "${PGSERVICE:?Set PGSERVICE in a protected pg_service.conf}"
export PGSSLMODE=verify-full
mkdir -p "$BACKUP_DIR"
name="t360-$(date -u +%Y%m%dT%H%M%SZ)-$$.dump"
tmp="$BACKUP_DIR/$name.partial"
trap 'rm -f "$tmp"' EXIT
pg_dump --no-owner --no-privileges --schema=t360_private --format=custom --file="$tmp"
pg_restore --list "$tmp" >/dev/null
mv "$tmp" "$BACKUP_DIR/$name"
printf 'Backup archive created: %s\n' "$BACKUP_DIR/$name"

# Set this only after verifying the dedicated remote and public encryption key.
case "${T360_OFFSITE_ENABLED:-0}" in
  0) ;;
  1) bash "$(dirname "${BASH_SOURCE[0]}")/offsite-backup.sh" "$BACKUP_DIR/$name" ;;
  *) echo 'Invalid T360_OFFSITE_ENABLED setting' >&2; exit 1 ;;
esac
