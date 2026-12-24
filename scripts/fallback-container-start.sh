#!/usr/bin/env bash
set -euo pipefail
# Temporary single-instance fallback only. Redis stores cache, rate limits and
# legacy session metadata, not project documents or accounts. No public Redis port.
if [[ "${REDIS_URL:-}" != "redis://127.0.0.1:6379" ]]; then
  exec node apps/api/dist/index.js
fi
redis-server --bind 127.0.0.1 --protected-mode yes --port 6379 --save "" --appendonly no --maxmemory 16mb --maxmemory-policy noeviction &
redis_pid=$!
api_pid=""
cleanup() {
  if [[ -n "$api_pid" ]]; then kill "$api_pid" 2>/dev/null || true; fi
  kill "$redis_pid" 2>/dev/null || true
}
trap cleanup EXIT
trap 'exit 143' TERM INT
for _ in {1..30}; do
  if redis-cli -h 127.0.0.1 ping 2>/dev/null | grep -qx PONG; then break; fi
  sleep 1
done
redis-cli -h 127.0.0.1 ping | grep -qx PONG
node apps/api/dist/index.js &
api_pid=$!
wait -n "$redis_pid" "$api_pid"
