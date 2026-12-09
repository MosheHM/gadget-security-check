#!/usr/bin/env bash
# Creates the public GitHub repo and pushes. Run AFTER `gh auth login` as MosheHM.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=MosheHM/gadget-security-check
gh repo view "$REPO" >/dev/null 2>&1 || gh repo create "$REPO" --public \
  --description "MCP server: security risk scores for gadgets from AliExpress, Amazon, Temu, eBay and more, with live CVE lookups (NVD, CIRCL, GitHub, CISA KEV) and an MCP Apps score card. Not affiliated with any store" \
  --homepage "https://gadget-security-check.vercel.app"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
git push -u origin main
gh repo edit "$REPO" --add-topic mcp,mcp-server,model-context-protocol,mcp-apps,mcp-ui,iot-security,cve,marketplace,chatgpt,security
echo "Done: https://github.com/$REPO"
