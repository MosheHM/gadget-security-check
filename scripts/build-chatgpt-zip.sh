#!/usr/bin/env bash
# Build the ChatGPT / Codex plugin submission ZIP from packages/chatgpt/.
# plugin.json must be at the ZIP root (no wrapper folder).
# Usage: bash scripts/build-chatgpt-zip.sh [output.zip]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/packages/chatgpt"
OUT="${1:-$ROOT/dist-packages/aliexpress-security-chatgpt-plugin.zip}"

# Keep the bundled skill in sync with the canonical one.
mkdir -p "$SRC/skills/product-security-check"
cp "$ROOT/skill/product-security-check/SKILL.md" "$SRC/skills/product-security-check/SKILL.md"

for f in plugin.json mcp.json skills/product-security-check/SKILL.md assets/icon.png; do
  [ -f "$SRC/$f" ] || { echo "missing: packages/chatgpt/$f" >&2; exit 1; }
done

node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const m = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const servers = Object.keys(m.mcpServers || {});
if (servers.length !== 1) throw new Error(`mcp.json must declare exactly one server, found ${servers.length}`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.name)) throw new Error("plugin name must be kebab-case");
console.log(`plugin ${p.name}@${p.version}; server ${servers[0]} -> ${m.mcpServers[servers[0]].url}; auth ${m.mcpServers[servers[0]].extensions?.["com.openai"]?.auth?.type}`);
' "$SRC/plugin.json" "$SRC/mcp.json"

mkdir -p "$(dirname "$OUT")"
rm -f "$OUT"
python3 - "$SRC" "$OUT" <<'PY'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for base, dirs, files in os.walk(src):
        dirs.sort()
        for name in sorted(files):
            if name == ".DS_Store":
                continue
            full = os.path.join(base, name)
            z.write(full, os.path.relpath(full, src))
PY

echo "built $OUT"
python3 -c 'import sys,zipfile; [print("  " + n) for n in zipfile.ZipFile(sys.argv[1]).namelist()]' "$OUT"
