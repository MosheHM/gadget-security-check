#!/usr/bin/env bash
# Creates the public GitHub repo and pushes. Run AFTER `gh auth login` as MosheHM.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=MosheHM/aliexpress-security-mcp
gh repo view "$REPO" >/dev/null 2>&1 || gh repo create "$REPO" --public \
  --description "MCP server: security risk score for AliExpress/marketplace electronics with live CVE lookups (NVD, CIRCL, GitHub, CISA KEV) and an MCP Apps score card" \
  --homepage "https://aliexpress-security-mcp.vercel.app"
git remote get-url origin >/dev/null 2>&1 || git remote add origin "https://github.com/$REPO.git"
git push -u origin main
gh repo edit "$REPO" --add-topic mcp,mcp-server,model-context-protocol,mcp-apps,mcp-ui,iot-security,cve,aliexpress,chatgpt,security
echo "Done: https://github.com/$REPO"
