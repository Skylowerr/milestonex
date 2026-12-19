#!/usr/bin/env bash
# Build contracts and export ABIs as TS modules for the web app (apps/web/src/abi).
set -euo pipefail
cd "$(dirname "$0")/.."
forge build "$@"
OUT=../apps/web/src/abi
mkdir -p "$OUT"
for c in ProjectFactory MilestoneEscrow ProjectRights MockUSD; do
  printf 'export const %sAbi = %s as const;\n' "$c" "$(jq '.abi' "out/$c.sol/$c.json")" > "$OUT/$c.ts"
  echo "exported $c"
done
