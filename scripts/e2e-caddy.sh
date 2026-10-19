#!/usr/bin/env bash
# 本番（kajims.com）と同じ配信の形をローカルで再現して E2E テストを流す。
#   A) ルート直下:  deploy/Caddyfile で dist を配信
#   B) サブパス:    BASE_PATH=/aws/ でビルドし、エッジ役（deploy/edge.local.Caddyfile）が /aws を外して A と同じ Caddy へ渡す
# 必要なもの: caddy コマンド（CADDY=/path/to/caddy で指定可）、npm ci 済みの node_modules
set -euo pipefail
cd "$(dirname "$0")/.."
CADDY="${CADDY:-caddy}"
TMP="$(mktemp -d)"
PIDS=()
cleanup() { for p in "${PIDS[@]:-}"; do kill "$p" 2>/dev/null || true; done; rm -rf "$TMP"; }
trap cleanup EXIT

wait_http() { for _ in $(seq 1 50); do curl -fsS -o /dev/null "$1" && return 0; sleep 0.2; done; echo "起動しない: $1" >&2; return 1; }

echo "== A) ルート直下 =="
npx vite build --outDir "$TMP/root" --emptyOutDir >/dev/null
SITE_ROOT="$TMP/root" PORT=18080 "$CADDY" run --config deploy/Caddyfile --adapter caddyfile >"$TMP/a.log" 2>&1 &
PIDS+=($!)
wait_http http://localhost:18080/
E2E_BASE_URL=http://localhost:18080/ npx playwright test "$@"

echo "== B) サブパス /aws/ =="
BASE_PATH=/aws/ npx vite build --outDir "$TMP/aws" --emptyOutDir >/dev/null
SITE_ROOT="$TMP/aws" PORT=18082 "$CADDY" run --config deploy/Caddyfile --adapter caddyfile >"$TMP/b-app.log" 2>&1 &
PIDS+=($!)
EDGE_PORT=18081 APP_UPSTREAM=localhost:18082 "$CADDY" run --config deploy/edge.local.Caddyfile --adapter caddyfile >"$TMP/b-edge.log" 2>&1 &
PIDS+=($!)
wait_http http://localhost:18081/aws/
E2E_BASE_URL=http://localhost:18081/aws/ npx playwright test "$@"
