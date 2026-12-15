#!/usr/bin/env bash
# Encrypt one verified local dump, then copy to an explicitly configured remote.
# No credentials on the command line; no deletion, sync, or plaintext upload.
set -euo pipefail
umask 077
: "${T360_BACKUP_RECIPIENT_FINGERPRINT:?Set the verified OpenPGP public key fingerprint}"
: "${T360_BACKUP_REMOTE:?Set the dedicated rclone remote:path}"
[[ "$T360_BACKUP_RECIPIENT_FINGERPRINT" =~ ^[A-Fa-f0-9]{40}$ ]] || { echo 'Expected full OpenPGP fingerprint' >&2; exit 1; }
[[ "$T360_BACKUP_REMOTE" =~ ^[a-zA-Z0-9_-]+:[a-zA-Z0-9_./-]+$ && "$T360_BACKUP_REMOTE" != *..* ]] || { echo 'Expected dedicated remote:path' >&2; exit 1; }
[[ $# == 1 && -f "$1" && ! -L "$1" && -r "$1" ]] || { echo 'Usage: offsite-backup.sh path/to/t360-*.dump' >&2; exit 1; }
src="$1"
name="$(basename "$src")"
[[ "$name" =~ ^t360-[0-9TZ-]+\.dump$ ]] || { echo 'Unexpected archive name' >&2; exit 1; }
pg_restore --list "$src" >/dev/null
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
cipher="$work/$name.gpg"
gpg --batch --yes --no-options --trust-model always --recipient "$T360_BACKUP_RECIPIENT_FINGERPRINT" --output "$cipher" --encrypt "$src"
test -s "$cipher"
# Upload ciphertext only; immutable names prevent accidental replacement.
dest="${T360_BACKUP_REMOTE%/}/$name.gpg"
rclone copyto --immutable "$cipher" "$dest"
# Download ciphertext to a separate file and compare all bytes; remote checksum
# support varies, so do not accept metadata alone as proof of upload.
rclone copyto "$dest" "$work/remote.gpg"
cmp -s "$cipher" "$work/remote.gpg"
echo 'Encrypted remote copy verified byte-for-byte. Local backup retained.'
