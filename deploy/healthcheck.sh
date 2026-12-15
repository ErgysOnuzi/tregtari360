#!/usr/bin/env bash
set -euo pipefail
: "${T360_HEALTH_URL:?Set HTTPS /api/health URL}"
case "$T360_HEALTH_URL" in https://*) ;; *) echo "HTTPS required" >&2; exit 1;; esac
body="$(curl --fail --silent --show-error --max-time 15 --retry 1 "$T360_HEALTH_URL")"
printf "%s" "$body" | python3 -c 'import json,sys; d=json.load(sys.stdin); assert d.get("ok") is True and d.get("database")=="postgres", "Unexpected health response"'
printf "T360 PostgreSQL health OK\n"
