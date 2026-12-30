#!/usr/bin/env bash
# Runs the SQL migrations and tests against a throwaway local Postgres.
# Needs postgres and psql on PATH (e.g. brew install postgresql).
set -euo pipefail
cd "$(dirname "$0")/.."

dir=$(mktemp -d)
port=54329
trap 'pg_ctl -D "$dir/data" stop -m immediate >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT

initdb -D "$dir/data" -U postgres -A trust >/dev/null
pg_ctl -D "$dir/data" -o "-p $port -k $dir -c listen_addresses=''" -l "$dir/log" -w start >/dev/null

run() { psql -X -q -v ON_ERROR_STOP=1 -h "$dir" -p "$port" -U postgres "$@"; }

run -f supabase/tests/00_stub_auth.sql
for f in supabase/migrations/*.sql; do run -f "$f"; done
for f in supabase/tests/*_test.sql; do echo "== $f"; run -At -f "$f"; done
