#!/usr/bin/env bash
# Build the Claude Desktop MCP Bundle (.mcpb) for local one-click install.
# The bundle must be self-contained: manifest.json + compiled dist/ + production node_modules.
# The @anthropic-ai/mcpb CLI is run through npx (not a project dependency).
# Usage: bash scripts/build-mcpb.sh [output.mcpb]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/dist-packages/aliexpress-security-mcp.mcpb}"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

cd "$ROOT"
echo "==> npm run build (produces dist/)"
npm run build --silent
[ -f dist/server.js ] || { echo "dist/server.js missing after build" >&2; exit 1; }

echo "==> validating manifest.json"
npx -y @anthropic-ai/mcpb validate manifest.json

echo "==> staging bundle in $STAGE"
cp manifest.json icon.png LICENSE README.md "$STAGE/"
cp -R dist "$STAGE/dist"
# Runtime dependencies only (puppeteer's optional browser stack is skipped; headless falls back gracefully).
cp package.json package-lock.json "$STAGE/"
(cd "$STAGE" && npm ci --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund --loglevel=error)
rm -f "$STAGE/package-lock.json"

mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
echo "==> packing"
npx -y @anthropic-ai/mcpb pack "$STAGE" "$OUT"
npx -y @anthropic-ai/mcpb info "$OUT" || true
ls -la "$OUT"
