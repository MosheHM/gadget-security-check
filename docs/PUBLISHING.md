# Distribution plan

How to get **Gadget Security Check** into every major LLM client and directory. The artifacts are built in this repo. Nothing here is published automatically: every submission step is manual and needs the owner's approval.

| | |
|---|---|
| Hosted endpoint | `https://gadget-security-check.vercel.app/mcp` (Streamable HTTP, stateless, **no auth**) |
| Health | `https://gadget-security-check.vercel.app/health` |
| Server card | `https://gadget-security-check.vercel.app/.well-known/mcp/server-card.json` |
| Domain-verification route | `https://gadget-security-check.vercel.app/.well-known/openai-apps-challenge` (token from `OPENAI_APPS_CHALLENGE`) |
| Source | `https://github.com/MosheHM/gadget-security-check` (MIT) |
| Registry name | `io.github.MosheHM/gadget-security-check` |

## Overview

| Channel | What users get | Artifact in this repo | Needs |
|---|---|---|---|
| Official MCP Registry | Machine-readable listing that other directories and clients ingest | [`server.json`](../server.json) | GitHub login as `MosheHM` |
| Claude Desktop: one-click local install | Desktop extension (`.mcpb`) that runs the server locally over stdio | [`manifest.json`](../manifest.json), [`scripts/build-mcpb.sh`](../scripts/build-mcpb.sh) → `dist-packages/gadget-security-check.mcpb` | Node.js 20+ on the user's machine |
| Claude directory | Connector listing (remote server) + plugin bundle (connector + skill) | [`packages/claude-plugin/`](../packages/claude-plugin/), [`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json) | Paid Claude plan (Pro/Max/Ultra/Team/Enterprise), public GitHub repo for the bundle |
| ChatGPT + Codex universal plugin directory | Plugin listing with the remote server + skill | [`packages/chatgpt/`](../packages/chatgpt/), [`scripts/build-chatgpt-zip.sh`](../scripts/build-chatgpt-zip.sh) → `dist-packages/gadget-security-check-chatgpt-plugin.zip` | OpenAI submission portal, domain verification |
| ChatGPT Developer Mode (personal test) | Custom MCP server in your own ChatGPT | none (UI only) | ChatGPT plan that allows custom MCP servers |
| mcp.so | Community directory listing | none (web form or GitHub issue) | Free (review) or $39 one-time (instant) |
| Agent CLIs (Claude Code, Codex, Cursor, Copilot CLI, Antigravity) | Local stdio or remote HTTP entry in the client's MCP config | see [README](../README.md#quick-start) | none |
| Agent Skill (shared) | Instructions on when and how to use the tools | [`skills/product-security-check/SKILL.md`](../skills/product-security-check/SKILL.md) | none |

> **Smithery is not a target.** Smithery stopped accepting new submissions, accounts and CLI publishing on 31 October 2026 and is now a curated directory.

## Build all packages

```bash
npm ci
npm run build              # compiles TypeScript to dist/ (required by the .mcpb bundle)
npm test                   # smoke + HTTP + UI + SSRF tests
npm run build:packages     # = build:mcpb + build:chatgpt -> dist-packages/
```

`dist/` and `dist-packages/` are git-ignored build output, so rebuild them after a fresh clone or a box reset.

---

## 1. GitHub (source of truth)

Directories link to the public repository, and the Claude plugin bundle is submitted from it.

```bash
gh auth login                       # once, as MosheHM
gh repo create MosheHM/gadget-security-check --public \
  --description "MCP server: security risk scores for gadgets from AliExpress, Amazon, Temu, eBay and more, with live CVE lookups and an MCP Apps card. Not affiliated with any store"
git remote add origin https://github.com/MosheHM/gadget-security-check.git
git push -u origin main
gh repo edit --add-topic mcp,mcp-server,model-context-protocol,mcp-apps,agent-skills,claude-plugin,chatgpt-plugin,iot-security,cve,marketplace,security
```

If the repo was created with a LICENSE commit, run `git pull --rebase origin main` before pushing. This repo already contains `LICENSE` (MIT).

## Rename history

The project was first published as `aliexpress-security-mcp` (v0.3.0) and renamed to **Gadget Security Check** (`gadget-security-check`, v0.4.0) so the name doesn't carry a store's trademark. What changed and what stays:

- GitHub repo: `MosheHM/aliexpress-security-mcp` → `MosheHM/gadget-security-check` (GitHub redirects the old URL).
- Hosted server: `https://gadget-security-check.vercel.app/mcp` is the main URL. `https://aliexpress-security-mcp.vercel.app/mcp` stays attached to the same Vercel project as an alias, so existing connectors keep working.
- MCP Registry: `io.github.MosheHM/gadget-security-check` 0.4.0 is active. `io.github.MosheHM/aliexpress-security-mcp` 0.3.0 is marked deprecated in favor of it.
- Unchanged on purpose: the `ALIEXPRESS_*` environment variables and `src/aliexpressApi.ts` (the optional AliExpress Affiliate API integration), and AliExpress-specific parsing code.

## 2. Official MCP Registry (registry.modelcontextprotocol.io)

[`server.json`](../server.json) is a **remote-only** entry (`remotes: [{type: "streamable-http", url: ".../mcp"}]`), so **no npm package is required**. `package.json` already carries `"mcpName": "io.github.MosheHM/gadget-security-check"`, which an npm-based registry publish would need if an npm package is added later.

```bash
# install the publisher CLI
curl -L "https://github.com/modelcontextprotocol/registry/releases/latest/download/mcp-publisher_$(uname -s | tr '[:upper:]' '[:lower:]')_$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/').tar.gz" | tar xz mcp-publisher

./mcp-publisher validate server.json     # or, from scratch: ./mcp-publisher init
./mcp-publisher login github             # device flow: open the URL, enter the code, sign in as MosheHM
./mcp-publisher publish
curl "https://registry.modelcontextprotocol.io/v0/servers?search=io.github.MosheHM/gadget-security-check"
```

Optional npm package (lets stdio users run `npx gadget-security-check`):

```bash
npm login
npm publish --access public          # prepublishOnly runs the build
# then add to server.json:
# "packages": [{ "registryType": "npm", "identifier": "gadget-security-check", "version": "0.4.0", "transport": { "type": "stdio" } }]
```

## 3. Claude

### 3a. Claude Desktop: `.mcpb` one-click local install

An MCP Bundle (`.mcpb`, formerly `.dxt`) is a ZIP with a `manifest.json` (manifest version 0.4) and the server. Double-clicking it installs the server in Claude Desktop, which then runs `node ${__dirname}/dist/server.js` over stdio.

```bash
npm run build:mcpb                   # = bash scripts/build-mcpb.sh
# -> dist-packages/gadget-security-check.mcpb
npx -y @anthropic-ai/mcpb validate manifest.json
npx -y @anthropic-ai/mcpb info dist-packages/gadget-security-check.mcpb
```

What `scripts/build-mcpb.sh` does:
1. Runs `npm run build` so `dist/` exists.
2. Validates `manifest.json`.
3. Stages `manifest.json`, `icon.png`, `LICENSE`, `README.md`, `dist/` and production `node_modules` (dev and optional dependencies such as puppeteer are skipped).
4. Packs the staging folder with `npx -y @anthropic-ai/mcpb pack` (the CLI is not a project dependency).

Manifest highlights:
- `server.type: "node"` and `entry_point: "dist/server.js"`.
- `compatibility.platforms: ["darwin", "win32", "linux"]` and `runtimes.node: ">=20.0.0"`.
- `tools[]` lists all six tools.
- Optional API keys (`NVD_API_KEY`, `GITHUB_TOKEN`, AliExpress app key/secret) are exposed as **sensitive** `user_config` fields and passed to the server as environment variables. They are never stored in the bundle.

Install: open the `.mcpb` file, or in Claude Desktop go to Settings → Extensions → Install Extension and pick the file. Attach it to a GitHub Release so users can download it.

> Directory note: Anthropic deprecated desktop-extension (MCPB) listings and no longer accepts local MCP servers packaged as MCPB in the Claude directory. MCPB remains a local, one-click install path. Directory distribution goes through a plugin bundle (3c).

### 3b. Claude directory: submit the remote server as an MCP connector

Portal: https://claude.ai/directory/manage (documentation: https://claude.com/docs/directory/publish). Anyone on a **paid Claude plan** (Pro, Max, Ultra, Team or Enterprise) can submit.

1. Open the developer portal → **New submission** → under **What would you like to submit?** choose **MCP connector**.
2. Server URL: `https://gadget-security-check.vercel.app/mcp`. Transport: Streamable HTTP. Authentication: **none**.
3. Listing details:
   - Name: *Gadget Security Check*
   - Description: the first paragraph of the README
   - Category: Shopping / Security
   - Icon: `icon.png`
4. Run the connector pre-submission checks. Every tool already has a `title` and the annotations `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`.

### 3c. Claude directory: submit the plugin bundle (connector + skill)

The plugin bundle is [`packages/claude-plugin/`](../packages/claude-plugin/):

```
packages/claude-plugin/
├── .claude-plugin/plugin.json              # manifest: name, displayName, version, description, author, license
├── .mcp.json                               # remote connector: {"type":"http","url":"https://gadget-security-check.vercel.app/mcp"}
├── skills/product-security-check/SKILL.md  # when/how to use the connector
├── README.md                               # >= 40 words (directory requirement) + privacy note
├── LICENSE                                 # MIT (directory requirement)
└── icon.png
```

```bash
claude plugin validate ./packages/claude-plugin     # local validation (Claude Code CLI)
claude plugin validate .                            # validates the marketplace at the repo root
```

Then, in the portal: **New submission** → **Plugin bundle** → point it at the public GitHub repo `MosheHM/gadget-security-check`, folder `packages/claude-plugin`. The repo must be public before the listing goes live. Submit the connector (3b) and the bundle from the same organization so they can be paired.

### 3d. Claude Code marketplace (no review needed)

The repo root has [`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json), which lists `packages/claude-plugin`. Once the repo is public:

```
/plugin marketplace add MosheHM/gadget-security-check
/plugin install gadget-security-check --marketplace MosheHM/gadget-security-check
```

## 4. ChatGPT + Codex universal plugin directory

### 4a. Personal test in Developer Mode (no submission)

1. ChatGPT (web) → **Plugins** → **＋** → **Add custom MCP server**. On older UIs: Settings → Apps & Connectors → Advanced → Developer mode → Create.
2. Name `Gadget Security Check`, URL `https://gadget-security-check.vercel.app/mcp`, Authentication **No authentication**.
3. Accept the risk notice → **Create**. You should see 6 tools.
4. New chat → `@Gadget Security Check` → paste a product link.

### 4b. Plugin ZIP package

[`packages/chatgpt/`](../packages/chatgpt/) is a portable Agent Plugins package:

```
packages/chatgpt/
├── plugin.json                             # Agent Plugins schema 1.0.0 + extensions.com.openai.interface
├── mcp.json                                # exactly one remote server, auth.type "none"
├── skills/product-security-check/SKILL.md  # copy of skills/product-security-check/SKILL.md
├── assets/icon.png                         # 512x512 square icon
└── README.md                               # not included in the ZIP
```

```bash
npm run build:chatgpt                # = bash scripts/build-chatgpt-zip.sh
# -> dist-packages/gadget-security-check-chatgpt-plugin.zip  (plugin.json at the ZIP root)
```

`mcp.json` declares the single remote server:

```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  "mcpServers": {
    "gadget-security-check": {
      "type": "streamable-http",
      "url": "https://gadget-security-check.vercel.app/mcp",
      "extensions": { "com.openai": { "auth": { "type": "none" } } }
    }
  }
}
```

> Schema note: the portable Agent Plugins `mcp.schema.json` (1.0.0) does not list the `extensions` key on server entries (`additionalProperties: false`). OpenAI's own packaging and submission docs, however, show exactly this `extensions["com.openai"].auth` block and require `auth.type` for new public submissions. The package follows OpenAI's submission guidance. If the portal flags it, the `extensions` block can be removed and authentication set to "none" in the dashboard instead.

### 4c. Public submission

1. OpenAI submission portal → **Upload plugin** → choose `dist-packages/gadget-security-check-chatgpt-plugin.zip`. The MCP server must be part of the initial ZIP.
2. **Authentication: no-auth.** Public remote MCP submissions accept **OAuth or no authentication only**. They do **not** accept API keys, fixed bearer tokens or non-empty server `headers`. Our hosted server is public and read-only; optional keys (NVD, GitHub, AliExpress) are **server-side environment variables** and are never requested from users. Do **not** enable `MCP_BEARER_TOKEN` on the endpoint used for the ChatGPT listing. It is declared as a **no-auth connector** (`auth.type: "none"`).
3. **Domain verification.** The portal shows a challenge token. Set it on the deployment and make sure it is served as plain text:

   ```bash
   vercel env add OPENAI_APPS_CHALLENGE production      # paste the token from the portal
   vercel deploy --prod                                  # redeploy so the function sees the new value
   curl -i https://gadget-security-check.vercel.app/.well-known/openai-apps-challenge
   # HTTP/2 200
   # content-type: text/plain; charset=utf-8
   # <exact token>
   ```

   The route lives in `src/http.ts` (`openAiAppsChallenge`) and is rewritten in `vercel.json`. It returns **404 while `OPENAI_APPS_CHALLENGE` is unset**, so an empty token is never published, and **405** for methods other than GET/HEAD. The response is the bare token, not JSON.
4. Resolve automated findings (Metadata & Skills, MCP scans). Review materials are already in `plugin.json`: 5 positive and 3 negative test cases under `extensions.com.openai.review.test_cases`, `commerce: false`, and release notes under `publication`. The demo video URL is required for an initial MCP review; add it in **Review details** or as `review.demo_recording_url`.
5. Submit for review. Once approved, choose when to publish.

### 4d. Requirements this package already meets

Sources: [Submit plugins](https://developers.openai.com/plugins/deploy/submission), [App review](https://developers.openai.com/plugins/deploy/app-review), [Plugin guidelines](https://developers.openai.com/plugins/plugin-guidelines), [ChatGPT UI](https://developers.openai.com/plugins/build/chatgpt-ui).

- Listing: `displayName` and `shortDescription` are 30 characters or fewer; no "MCP" or "Plugin" in the name; category is a dashboard category (`Security`); website, support, privacy and terms URLs are HTTPS ([PRIVACY.md](../PRIVACY.md), [TERMS.md](../TERMS.md)); at most 3 default prompts. `scripts/build-chatgpt-zip.sh` fails the build if any of these break.
- Tools: every tool has a `title` and explicit `readOnlyHint`, `destructiveHint` and `openWorldHint` booleans (checked in `scripts/http-test.mjs`). `openWorldHint` is `true` for tools that call outside services and `false` for `server_status` and `list_heuristics`.
- UI resource: `_meta.ui.domain` is set (required for plugins with UI; override with `UI_DOMAIN` when self-hosting) and `_meta.ui.csp` declares empty `connectDomains` / `resourceDomains`, because the card is self-contained and makes no network requests.
- Auth: none. No API keys or headers are asked of users.
- Submission materials (field values, test cases, screenshots): [`submission/chatgpt/`](../submission/chatgpt/).

## 5. mcp.so

- **Free:** comment on the pinned intake issue https://github.com/chatmcp/mcpso/issues/1 with the repository URL and a short description.
- **Paid ($39 one-time):** web form at https://mcp.so/submit. It publishes immediately, with verification and featured placement.

Listing data:
- Name: `Gadget Security Check`
- URL: `https://github.com/MosheHM/gadget-security-check`
- Server config:
  ```json
  { "mcpServers": { "gadget-security-check": { "url": "https://gadget-security-check.vercel.app/mcp" } } }
  ```
- Description: the first paragraph of the README. Tags: security, iot, cve, shopping.

## 6. Agent Skill (shared across providers)

[`skills/product-security-check/SKILL.md`](../skills/product-security-check/SKILL.md) follows the [Agent Skills specification](https://agentskills.io/specification):
- YAML frontmatter with the required `name` (lowercase, hyphens, equal to the parent folder) and `description` (what it does and when to use it), plus optional `license`.
- The body says **when** to use the tool (the user shares an AliExpress/Amazon/Temu/eBay/Shein/Banggood/Wish electronics link or asks whether a device is safe) and **how** (call `score_product` with the URL or pasted details, use `search_vulnerabilities` for a brand or model, then read the score card: score, risk level, signals, CVEs, mitigations).

It is the single source. Both build scripts and the packages copy it:
- ChatGPT ZIP: `packages/chatgpt/skills/product-security-check/SKILL.md` (synced by `scripts/build-chatgpt-zip.sh`).
- Claude plugin bundle: `packages/claude-plugin/skills/product-security-check/SKILL.md`.

Manual install for local agents: copy the folder to `~/.claude/skills/product-security-check/` (Claude Code), `~/.codex/skills/product-security-check/` (Codex), or upload it as a skill in claude.ai / ChatGPT where the plan supports custom skills.

```bash
npx -y skills-ref validate ./skills/product-security-check
```

## 7. Agent CLIs (stdio or remote)

```bash
# local stdio
claude mcp add --scope user gadget-security-check -- node /abs/path/dist/server.js
codex mcp add gadget-security-check -- node /abs/path/dist/server.js
copilot mcp add gadget-security-check -- node /abs/path/dist/server.js
agy mcp add gadget-security-check node /abs/path/dist/server.js

# remote Streamable HTTP
claude mcp add --scope user --transport http gadget-security-check https://gadget-security-check.vercel.app/mcp
codex mcp add gadget-security-check --url https://gadget-security-check.vercel.app/mcp
```

Cursor: add the server to `~/.cursor/mcp.json` (see [README](../README.md#quick-start)).

## Checklist before any submission

- [ ] Repo `MosheHM/gadget-security-check` is public and up to date.
- [ ] Hosted `/mcp` answers `initialize` (run `node scripts/remote-check.mjs https://gadget-security-check.vercel.app/mcp`).
- [ ] `MCP_BEARER_TOKEN` is **unset** on the hosted endpoint (no-auth connectors only for ChatGPT public submission).
- [ ] `npm run build && npm test` green; `./mcp-publisher validate server.json` passes.
- [ ] `dist-packages/` rebuilt from the commit being submitted.
- [ ] Owner approval obtained for each publish or submission.
