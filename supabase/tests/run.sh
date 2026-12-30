#!/usr/bin/env bash
# Applies the migrations to a throwaway Postgres cluster and runs the security tests.
# Needs Postgres 15+ installed. Set PG_BIN if initdb is not on your PATH.
set -euo pipefail
cd "$(dirname "$0")/.."
PG_BIN=${PG_BIN:-$(dirname "$(command -v initdb || ls /usr/lib/postgresql/*/bin/initdb | tail -1)")}
dir=$(mktemp -d)
as_pg() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$dir"
trap 'as_pg "$PG_BIN/pg_ctl -D $dir/data stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
as_pg "$PG_BIN/initdb -D $dir/data -U postgres -E UTF8 --locale=C.UTF-8" >/dev/null
as_pg "$PG_BIN/pg_ctl -D $dir/data -o '-k $dir -c listen_addresses= -c wal_level=logical' -l $dir/log start" >/dev/null
for f in tests/shim.sql migrations/*.sql tests/security.sql; do
  psql -h "$dir" -U postgres -d postgres -v ON_ERROR_STOP=1 -q -o /dev/null -f "$f"
done
echo "Database tests passed."
