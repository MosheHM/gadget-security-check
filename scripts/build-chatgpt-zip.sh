#!/usr/bin/env bash
# Build the ChatGPT / Codex plugin submission ZIP from packages/chatgpt/.
# plugin.json must be at the ZIP root (no wrapper folder).
# Usage: bash scripts/build-chatgpt-zip.sh [output.zip]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/packages/chatgpt"
OUT="${1:-$ROOT/dist-packages/gadget-security-check-chatgpt-plugin.zip}"

# Keep the bundled skill in sync with the canonical one.
mkdir -p "$SRC/skills/product-security-check"
cp "$ROOT/skills/product-security-check/SKILL.md" "$SRC/skills/product-security-check/SKILL.md"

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
const oa = p.extensions?.["com.openai"] ?? {}, i = oa.interface ?? {}, problems = [];
const len = (k, max) => { if (typeof i[k] !== "string" || !i[k].trim()) problems.push(`interface.${k} missing`); else if (i[k].length > max) problems.push(`interface.${k} is ${i[k].length} chars (max ${max})`); };
len("displayName", 30); len("shortDescription", 30); len("longDescription", 4000); len("developerName", 80);
for (const k of ["websiteURL", "supportURL", "privacyPolicyURL", "termsOfServiceURL"]) if (!/^https:\/\//.test(i[k] ?? "")) problems.push(`interface.${k} must be an HTTPS URL`);
if (/\b(mcp|plugin)\b/i.test(i.displayName ?? "")) problems.push("displayName must not include MCP / Plugin");
if ((i.defaultPrompt ?? []).length > 3 || (i.defaultPrompt ?? []).some((d) => d.length > 128 || d.includes("@"))) problems.push("defaultPrompt: at most 3, each <= 128 chars, no @mentions");
const tc = oa.review?.test_cases;
if (tc && (tc.positive?.length !== 5 || tc.negative?.length !== 3)) problems.push("review.test_cases needs exactly 5 positive and 3 negative cases");
for (const c of tc?.positive ?? []) if (!c.description || !c.prompt || !c.tools_triggered || !c.expected_behavior) problems.push(`positive case "${c.description}" is incomplete`);
if (oa.review && ("test_credentials" in oa.review || "reviewer_instructions" in oa.review)) problems.push("review must not contain test_credentials / reviewer_instructions");
if (problems.length) throw new Error("plugin.json submission checks failed:\n  - " + problems.join("\n  - "));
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
            if name in (".DS_Store", "README.md"):
                continue
            full = os.path.join(base, name)
            z.write(full, os.path.relpath(full, src))
PY

echo "built $OUT"
python3 -c 'import sys,zipfile; [print("  " + n) for n in zipfile.ZipFile(sys.argv[1]).namelist()]' "$OUT"
