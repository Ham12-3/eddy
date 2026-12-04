#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != Darwin ]]; then
  echo "Run dev:mac on a Mac." >&2
  exit 1
fi
cd "$(dirname "$0")/.."
pg_prefix="$(brew --prefix postgresql@16)"
for program in initdb postgres pg_ctl; do
  [[ -x "$pg_prefix/bin/$program" ]] || { echo "Install PostgreSQL 16 with brew install postgresql@16." >&2; exit 1; }
done
mkdir -p resources
if [[ -L resources/postgres ]]; then
  ln -sfn "$pg_prefix" resources/postgres
elif [[ ! -e resources/postgres ]]; then
  ln -s "$pg_prefix" resources/postgres
else
  echo "The generated resources/postgres directory is already in use. Use a fresh Mac checkout." >&2
  exit 1
fi
pnpm build:hints
pnpm build:python
pnpm build:shell
pnpm build:scene-check
pnpm build:web
if [[ "${1:-}" == "--test" ]]; then
  exec pnpm test:app
fi
exec pnpm start
