# Publishing checklist

Live endpoint: `https://aliexpress-security-mcp.vercel.app/mcp` (Streamable HTTP, stateless, no auth).
Health: `https://aliexpress-security-mcp.vercel.app/health`. Server card: `/.well-known/mcp/server-card.json`.

## 1. GitHub (MosheHM/aliexpress-security-mcp)

```bash
gh auth login                       # once, as MosheHM
gh repo create MosheHM/aliexpress-security-mcp --public --license=mit \
  --description "MCP server: security risk score for AliExpress/marketplace electronics with live CVE lookups and an MCP Apps card"
git remote add origin https://github.com/MosheHM/aliexpress-security-mcp.git
git push -u origin main
gh repo edit --add-topic mcp,mcp-server,model-context-protocol,mcp-apps,iot-security,cve,aliexpress,chatgpt,security
```

If the repo was created with a LICENSE commit, use `git pull --rebase origin main` before pushing, or create it with no license file (this repo already contains `LICENSE`).

## 2. Official MCP Registry (registry.modelcontextprotocol.io)

`server.json` is a remote-only entry, so no npm package is needed. It passes `mcp-publisher validate`.

```bash
curl -L "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz" | tar xz mcp-publisher
./mcp-publisher login github        # device flow: open the URL, enter the code, as MosheHM
./mcp-publisher publish
curl "https://registry.modelcontextprotocol.io/v0/servers?search=io.github.MosheHM/aliexpress-security-mcp"
```

Optionally, publish to npm as well, then add a `packages` entry to `server.json` (`registryType: npm`, `identifier: aliexpress-security-mcp`, `version`, `transport: {type: stdio}`). `package.json` already carries the matching `mcpName`.

```bash
npm login                            # or set an automation token in ~/.npmrc
npm publish --access public
```

## 3. Smithery (smithery.ai)

URL publishing needs no manifest. Smithery scans the public endpoint and falls back to `/.well-known/mcp/server-card.json`.
- Web: https://smithery.ai/new → sign in with GitHub → enter `https://aliexpress-security-mcp.vercel.app/mcp` → finish.
- CLI: `npx @smithery/cli auth login` then `npx @smithery/cli mcp publish "https://aliexpress-security-mcp.vercel.app/mcp" -n <your-smithery-namespace>/aliexpress-security-mcp`

## 4. mcp.so

Sign in at https://mcp.so (GitHub/Google) → **Submit** → fill in:
- Name: `AliExpress Security MCP`
- URL: `https://github.com/MosheHM/aliexpress-security-mcp`
- Server config:
  ```json
  { "mcpServers": { "aliexpress-security": { "url": "https://aliexpress-security-mcp.vercel.app/mcp" } } }
  ```
- Description: the first paragraph of the README. Tags: security, iot, cve, shopping.

## 5. ChatGPT

1. ChatGPT (web) → **Plugins** → **＋** → **Add custom MCP server**. On older UIs: Settings → Apps & Connectors → Advanced → Developer mode → Create.
2. Name `AliExpress Security`, URL `https://aliexpress-security-mcp.vercel.app/mcp`, Authentication **No authentication**.
3. Check "I understand and want to continue", then **Create**. You should see 6 tools: `score_product`, `search_vulnerabilities`, `search`, `fetch`, `server_status`, `list_heuristics`.
4. New chat → `@AliExpress Security` → e.g. "Score this: https://www.aliexpress.com/item/1005008248173007.html", or paste the listing text.
