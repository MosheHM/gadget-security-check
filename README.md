# 🛡️ Gadget Security Check

[![CI](https://github.com/MosheHM/gadget-security-check/actions/workflows/ci.yml/badge.svg)](https://github.com/MosheHM/gadget-security-check/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP%20%2B%20stdio-blue)](https://modelcontextprotocol.io)
[![MCP Apps](https://img.shields.io/badge/MCP%20Apps-score%20card-purple)](https://github.com/modelcontextprotocol/ext-apps)
[![Live](https://img.shields.io/badge/live-gadget--security--check.vercel.app-black)](https://gadget-security-check.vercel.app)

**An open-source MCP server that answers the question: "Is this cheap gadget a security risk?"**

Give it a product link from **AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish** or any other shop, or paste the listing text. It returns:
- a **0–100 security risk score** (low / medium / high);
- documented red flags with mitigations and references;
- **live CVE intelligence** from NVD, CIRCL, GitHub Security Advisories and CISA KEV;
- an **interactive score card** rendered through **MCP Apps** (`text/html;profile=mcp-app`, the open standard by Ido Salomon & Liad Yosef, now adopted by ChatGPT and Claude), with an MCP-UI fallback.

Use it from ChatGPT, Claude, Cursor, Codex, Copilot or any MCP client. Run it locally over stdio, or remotely over Streamable HTTP.

**Website:** https://gadget-security-check-site.vercel.app (source in [`site/`](site/): Next.js + Tailwind, with a [Remotion](https://www.remotion.dev) Player demo)

<p align="center"><img src="submission/promotion/gadget-security-check-demo.gif" width="420" alt="Animated demo: a CarPlay adapter listing is scanned, risk signals and CVE IDs appear, and the risk gauge reaches 74 out of 100, high risk"></p>

### One-click install

[![Add to Cursor](https://img.shields.io/badge/Cursor-Add%20MCP%20server-000000?logo=cursor&logoColor=white)](cursor://anysphere.cursor-deeplink/mcp/install?name=gadget-security-check&config=eyJ1cmwiOiJodHRwczovL2dhZGdldC1zZWN1cml0eS1jaGVjay52ZXJjZWwuYXBwL21jcCJ9)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install%20MCP%20server-0098FF?logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=gadget-security-check&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fgadget-security-check.vercel.app%2Fmcp%22%7D)
[![Install in VS Code Insiders](https://img.shields.io/badge/VS_Code_Insiders-Install%20MCP%20server-24bfa5?logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=gadget-security-check&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fgadget-security-check.vercel.app%2Fmcp%22%7D&quality=insiders)
[![Add to Kiro](https://kiro.dev/images/add-to-kiro.svg)](https://kiro.dev/launch/mcp/add?name=gadget-security-check&config=%7B%22url%22%3A%22https%3A%2F%2Fgadget-security-check.vercel.app%2Fmcp%22%2C%22disabled%22%3Afalse%2C%22autoApprove%22%3A%5B%5D%7D)
[![Add to LM Studio](https://img.shields.io/badge/LM_Studio-Add%20MCP%20server-5b5bd6)](lmstudio://add_mcp?name=gadget-security-check&config=eyJ1cmwiOiJodHRwczovL2dhZGdldC1zZWN1cml0eS1jaGVjay52ZXJjZWwuYXBwL21jcCJ9)
[![Add to Goose](https://img.shields.io/badge/Goose-Add%20extension-f59e0b)](goose://extension?url=https%3A%2F%2Fgadget-security-check.vercel.app%2Fmcp&transport=streamable_http&id=gadget-security-check&name=Gadget%20Security%20Check&description=Security%20risk%20scores%20for%20gadgets%2C%20with%20live%20CVE%20lookups)

```bash
claude mcp add --transport http gadget-security-check https://gadget-security-check.vercel.app/mcp   # Claude Code
codex mcp add gadget-security-check --url https://gadget-security-check.vercel.app/mcp               # Codex CLI
gemini extensions install https://github.com/MosheHM/gadget-security-check                          # Gemini CLI
npx skills add MosheHM/gadget-security-check                                                          # Agent Skill only
```

Windsurf, Zed, Cline, Continue, JetBrains, Copilot CLI, Antigravity, Copilot Studio, LangChain, OpenAI Agents SDK, Vercel AI SDK and more: see **[docs/INSTALL.md](docs/INSTALL.md)**. A plain REST/OpenAPI wrapper (`/openapi.json`, `POST /v1/score_product`) is also available.

<p align="center"><img src="examples/screenshot-mcp-apps.png" width="560" alt="Gadget Security Check score card for a wireless CarPlay adapter: high risk"></p>

## Listings

<a href="https://glama.ai/mcp/servers/MosheHM/gadget-security-check"><img width="380" alt="Gadget Security Check MCP server" src="https://glama.ai/mcp/servers/MosheHM/gadget-security-check/badges/card.svg"></a>

Browse the tools, see the quality score and try the server online on its [Glama listing](https://glama.ai/mcp/servers/MosheHM/gadget-security-check) (test it with [MCP Inspector](https://glama.ai/mcp/inspector)). It is also in the [official MCP Registry](https://registry.modelcontextprotocol.io/) as `io.github.MosheHM/gadget-security-check`.

---

> **Not affiliated with any store.** not affiliated with, endorsed by or sponsored by AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or any other store or brand. Store and brand names are trademarks of their owners and are used only to say which product pages the tool can read.

## Why this exists

Cheap marketplace electronics are a top source of real-world IoT compromise. Recent examples:
- **IP cameras / baby monitors** using P2P cloud SDKs (iLnkP2P, ThroughTek Kalay, CamHi): devices reachable by UID, with hard-coded credentials.
- **White-label cloud platforms**: Meari/CloudEdge (~1.1M cameras, 2026), EseeCloud (CISA ICSA-26-288-02), and the Naxclow doorbells sold on Temu (CISA ICSA-26-162-02).
- **Wireless CarPlay / Android Auto dongles**: unsigned firmware updates over Wi-Fi (CarlinKit CVE-2025-2763) and the AirBorne AirPlay/CarPlay SDK RCE (CVE-2025-24132).
- **GPS trackers / kids' watches**: SinoTrack CVE-2025-5484, and the ~36M SETracker/SinoTrack/TKSTAR devices from DEF CON 34 (2026).
- **Android TV boxes** shipped with BADBOX / Vo1d malware.
- **Bluetooth audio** on Airoha chipsets (CVE-2025-20700/20701/20702).
- **Smart locks** on TTLock/Sciener (CERT VU#949046).

The full, dated and sourced research is in **[RESEARCH.md](RESEARCH.md)**. Every heuristic in the scorer points back to it.

## Tools

| Tool | What it does |
|---|---|
| `score_product` | Fetches the listing: the official AliExpress Affiliate API → plain HTTP → headless Chrome (local only). Accepts pasted details as fallback. Scores it, cross-references detected chipsets, SDKs, apps and brands against live CVE sources, and returns Markdown + `structuredContent` + the MCP Apps card. |
| `search_vulnerabilities` | Live search of NVD 2.0, CIRCL Vulnerability-Lookup, GitHub Advisories and CISA KEV for a brand, model, chipset, SDK or keyword. Returns CVE id, severity/CVSS, dates, summary, link and KEV flag, sorted by recency or severity. Each source degrades independently. |
| `search` / `fetch` | The same vulnerability data in the **OpenAI search/fetch shape** (`{results:[{id,title,url}]}` / `{id,title,text,url,metadata}`), for ChatGPT connectors and deep research. |
| `server_status` | Which optional capabilities are configured. Booleans only, never values. |
| `list_heuristics` | Dumps the categories, signals, weights and references in use. |

All tools are **read-only** (`readOnlyHint: true`). The server never writes anywhere except its own cache.

## Quick start

### 1. Use the hosted endpoint (nothing to install)

```
https://gadget-security-check.vercel.app/mcp      (Streamable HTTP, no auth)
https://gadget-security-check.vercel.app/health
```

> The public hosted instance is free and rate-limited. It runs with no AliExpress API keys and no headless browser, and makes one plain request to the page you give it. Marketplaces that answer with a bot check (AliExpress often does) give URL-only results. Paste the title/specs, or self-host with your own keys, for full results.

### 2. Run locally over stdio (full browser fetch)

```bash
git clone https://github.com/MosheHM/gadget-security-check.git
cd gadget-security-check
npm ci && npm run build
cp .env.example .env && chmod 600 .env    # optional keys, see below
```

Add it to your client:

```jsonc
// Claude Desktop / Cursor (~/.cursor/mcp.json) / any "mcpServers" config
{
  "mcpServers": {
    "gadget-security-check": {
      "command": "node",
      "args": ["/absolute/path/to/gadget-security-check/dist/server.js"]
    }
  }
}
```

```bash
claude mcp add --scope user gadget-security-check -- node /abs/path/dist/server.js     # Claude Code
codex mcp add gadget-security-check -- node /abs/path/dist/server.js                  # Codex CLI
copilot mcp add gadget-security-check -- node /abs/path/dist/server.js                # GitHub Copilot CLI
agy mcp add gadget-security-check node /abs/path/dist/server.js                       # Antigravity
```

For the headless-browser fetch, install Chrome or Chromium (`npx @puppeteer/browsers install chrome@stable`) or set `CHROME_PATH`.

### 3. Run as an HTTP server

```bash
npm run start:http                 # = node dist/server.js --http   (PORT=8080, HOST=0.0.0.0)
curl http://localhost:8080/health
```

### 4. Docker

```bash
docker build -t gadget-security-check .
docker run -p 8080:8080 --env-file .env gadget-security-check
# or: docker compose up -d      (image on GHCR after the first tagged release: ghcr.io/moshehm/gadget-security-check)
```

The image is a slim Node 22 image running as a non-root user, with a `HEALTHCHECK`. It has **no Chrome**: hosted mode relies on the AliExpress API plus plain fetch.

### 5. Deploy to Vercel

The repo includes `vercel.json` and `api/mcp.js`.
- The MCP server runs as a stateless Vercel Function (`maxDuration` 120 s).
- `/mcp`, `/health` and `/.well-known/mcp/server-card.json` are rewritten to that function. `public/index.html` is the landing page.

```bash
vercel deploy --prod
vercel env add NVD_API_KEY production      # optional, see the table below
```

Render, Railway and Fly.io work with the Dockerfile as-is. Use them if you prefer a long-running process, for example to share the in-memory rate limit and cache across requests.

## HTTP endpoint details

| Path | Method | Purpose |
|---|---|---|
| `/mcp` | `POST` | MCP Streamable HTTP, **stateless** (a fresh server per request, JSON responses), so it scales horizontally and works on serverless |
| `/mcp` | `GET` / `DELETE` | `405`: the server keeps no SSE streams or sessions |
| `/health` | `GET` | `{status, version, uptimeSec, capabilities}`, booleans only |
| `/.well-known/mcp/server-card.json` | `GET` | Static server card (SEP-1649) generated from the real `tools/list`, for registries and scanners |
| `/openapi.json` | `GET` | OpenAPI 3.0 description of the REST wrapper, generated from the real tool list |
| `/v1/score_product`, `/v1/search_vulnerabilities`, `/v1/list_heuristics` | `POST` | Plain JSON REST wrapper over the read-only tools (same code, validation, SSRF guard and rate limit as `/mcp`); `400` on invalid input |

Hardening:
- Per-IP rate limit (`RATE_LIMIT_PER_MIN`, default 60). It is in-memory, per instance.
- Body limit (`MAX_BODY_BYTES`, default 1 MB).
- Per-request timeout (`REQUEST_TIMEOUT_MS`, default 120 s), plus header and keep-alive timeouts.
- CORS (`CORS_ORIGIN`, default `*`) and `nosniff` headers.
- Structured JSON logs on stderr, with every configured secret redacted.
- Graceful shutdown on SIGTERM/SIGINT.
- Optional static bearer auth (`MCP_BEARER_TOKEN`), compared in constant time.
- Optional Host-header allow-list (`ALLOWED_HOSTS`) against DNS rebinding, and a JSON-only `Content-Type` check (415 otherwise).
- **SSRF guard** on product URLs. Only public `http`/`https` URLs on ports 80/443 are fetched:
  - loopback, private, link-local (cloud metadata), CGNAT, multicast and reserved addresses are refused, by literal IP or by DNS answer;
  - redirects are followed manually and every hop is re-checked;
  - the headless browser applies the same check to every top-level navigation;
  - response bodies are capped at 5 MB.

## Configuration (environment only; every key is optional)

Keys are read from the process environment or from a `.env` file next to `package.json`, or from the file named by `ASM_ENV_FILE`. The server warns if `.env` is not mode `600`.
- Keys are never logged and never returned by any tool. `/health` and `server_status` show only `true`/`false`.
- `.env`, `dist/` and `cache-data/` are git-ignored.

| Variable | Default | Effect |
|---|---|---|
| `NVD_API_KEY` | – | NVD at 50 requests/30 s instead of about 1 per 6.5 s. Free key: https://nvd.nist.gov/developers/request-an-api-key |
| `GITHUB_TOKEN` | – | GitHub Advisories via GraphQL (fine-grained token, **no** repository permissions). Without it: REST, 60 requests/h, package-name match |
| `ALIEXPRESS_APP_KEY` / `ALIEXPRESS_APP_SECRET` | – | Official AliExpress Affiliate API (`aliexpress.affiliate.productdetail.get`). **Recommended for hosted use**: no captchas. Register at https://openservice.aliexpress.com |
| `ALIEXPRESS_TRACKING_ID`, `ALIEXPRESS_TARGET_CURRENCY` (USD), `ALIEXPRESS_TARGET_LANGUAGE` (EN), `ALIEXPRESS_SHIP_TO` (IL) | | Affiliate API options |
| `MCP_TRANSPORT` | `stdio` | `http` starts the HTTP server (same as `--http`) |
| `PORT` / `HOST` | `8080` / `0.0.0.0` | HTTP listen address |
| `MCP_BEARER_TOKEN` | – | Require `Authorization: Bearer <token>` on `/mcp` |
| `ALLOWED_HOSTS` | – | Comma-separated Host-header allow-list (DNS-rebinding protection). Empty = any Host |
| `TRUST_PROXY` | off (on for Vercel) | Use `X-Forwarded-For` / `X-Real-IP` for per-IP rate limiting. Leave off unless you run behind a trusted proxy |
| `RATE_LIMIT_PER_MIN`, `MAX_BODY_BYTES`, `REQUEST_TIMEOUT_MS`, `CORS_ORIGIN`, `LOG_LEVEL` | 60, 1e6, 120000, `*`, `info` | HTTP hardening |
| `HEADLESS` | `auto` (stdio) / `off` (http) | Headless Chrome fetch: `auto` = always for AliExpress, `on`, `off` |
| `CHROME_PATH`, `HEADLESS_RETRIES` (2), `HEADLESS_TIMEOUT_MS` (60000), `FETCH_TIMEOUT_MS` (12000) | | Fetch tuning |
| `LIVE_CVE` | `on` | Live CVE cross-reference inside `score_product` |
| `CACHE_DIR`, `CACHE_TTL_HOURS` | `./cache-data` (`/tmp/...` on Vercel), 6 | Vulnerability lookup cache (files mode 600) |
| `LEGACY_UI` | `auto` (stdio) / `never` (http) | Embed the MCP-UI card for hosts without MCP Apps support |

## How scoring works

1. **Fetch.** Methods are tried in order: Affiliate API (if keys) → HTTP (og/JSON-LD/embedded state) → headless Chrome (local).
   - Headless Chrome captures AliExpress's product JSON (`mtop.aliexpress.pdp.*`) and the full description.
   - Every attempt and its outcome is reported in `fetch.attempts`. Pasted fields always override fetched ones.
2. **Category base score.** TV box 72, CarPlay dongle 68, GPS tracker 66, car head unit 62, IP camera 60, smart lock 58, smart plug 42, Bluetooth audio 35, USB charger 25 …
3. **Signals.** Regex rules over the full listing text add or subtract weight: P2P apps (+10), Tuya cloud, a published update commitment (−6), local RTSP/ONVIF (−6), Matter/local-first (−8) …
   - Metadata rules then apply for generic brand, price floor and seller rating.
4. **Live CVE cross-reference.**
   - Detected components (iLnkP2P, Kalay, CamHi, Hikvision, Dahua, Xiongmai, Tuya, TTLock, Allwinner, Rockchip, Amlogic, Airoha, ESP32, BusyBox, GoAhead …) are queried live.
   - Scoring: **+3** per high/critical CVE published in the last 365 days (max +9 per component), **+8** if any CVE is in CISA KEV, **+20** total cap.
   - If nothing specific is detected, a category query (for example "CarPlay") is used at half weight.
5. **Band**: < 35 low, 35–64 medium, ≥ 65 high.
   - **Confidence** is `medium` when a category was detected from real content, and `low` for URL-only results.
   - `breakdown[]` shows exactly which rule contributed what.

### Tuning

Everything is data in **`src/heuristics.ts`**: `CATEGORIES`, `SIGNALS`, `METADATA_RULES`, `COMPONENTS`, `LIVE_RULES`, `REFERENCES` and `BANDS`. Add only **verified** references, then run `npm test` and check `breakdown`.

## Example

`score_product` with `{ "title": "1080P WiFi IP Camera P2P CamHi App baby monitor", "price": "US $8.50" }` against the live endpoint:

```
score 95 HIGH, live: ok +9 (queried CamHi)
[critical] Insecure P2P cloud relay (UID-based access)
[critical] Shared white-label cloud platforms still being broken in 2026
[high]     Default/hardcoded credentials and Telnet
[high]     Weak account pairing / stills leaked by serial number
[high]     Live: recent high/critical CVEs for "CamHi"
[medium]   No published security-update period · Product targets children/elderly · No identifiable brand
[low]      Price ~$8.50 is at the bottom of the category
```

`search_vulnerabilities {"query":"Hikvision","limit":5}` (sources: nvd=ok, circl=ok, cisa-kev=ok):

```
CVE-2026-85544 medium 6.1 2026-09-10
CVE-2026-85545 high   7.1 2026-09-10
CVE-2026-16843 high   7.2 2026-07-31  …   KEV matches: CVE-2021-36260, CVE-2017-7921
```

More JSON outputs are in [`examples/`](examples/). The legacy MCP-UI card: [`examples/screenshot-legacy-mcp-ui.png`](examples/screenshot-legacy-mcp-ui.png).

## Install paths by provider

| Provider | Install path | Artifact / location |
|---|---|---|
| **Claude Desktop** (local, one-click) | Download `gadget-security-check.mcpb` and open it, or use Settings → Extensions → Install Extension | [`manifest.json`](manifest.json), built by `npm run build:mcpb` |
| **Claude** (claude.ai, Cowork, Claude Code): directory | Remote server listed as an **MCP connector**, plus a **plugin bundle** (connector + skill) | [`packages/claude-plugin/`](packages/claude-plugin/) |
| **Claude Code**: marketplace | `/plugin marketplace add MosheHM/gadget-security-check` then `/plugin install gadget-security-check --marketplace MosheHM/gadget-security-check` | [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json) |
| **ChatGPT** (personal test) | Plugins → ＋ → Add custom MCP server → URL `https://gadget-security-check.vercel.app/mcp`, **No authentication** | none |
| **ChatGPT + Codex**: universal plugin directory | Upload the plugin ZIP in the OpenAI submission portal; domain verification via `/.well-known/openai-apps-challenge` | [`packages/chatgpt/`](packages/chatgpt/), built by `npm run build:chatgpt` |
| **Official MCP Registry** | `mcp-publisher login github && mcp-publisher publish` | [`server.json`](server.json) |
| **mcp.so** | Free: comment on the intake issue. Paid: $39 one-time web form | none |
| **Agent CLIs** (Claude Code, Codex CLI, Cursor, Copilot CLI, Antigravity) | Local stdio or remote HTTP entry in the client's MCP config (see [Quick start](#quick-start)) | `dist/server.js` or the hosted URL |
| **Agent Skill** (any skills-capable agent) | Copy [`skills/product-security-check/`](skills/product-security-check/) into the agent's skills folder; it is also bundled in the Claude and ChatGPT packages | [`skills/product-security-check/SKILL.md`](skills/product-security-check/SKILL.md) |

### ChatGPT personal test

ChatGPT implements MCP Apps, so the score card renders inline.
1. Go to ChatGPT → **Plugins** (Settings → Apps & Connectors on older UIs) → **＋** → **Add custom MCP server**.
2. Fill in:
   - Name: `Gadget Security Check`
   - URL: `https://gadget-security-check.vercel.app/mcp` (or your own deployment)
   - Authentication: **No authentication**
3. Accept the risk notice, then choose **Create**.
4. In a chat, type `@Gadget Security Check` and paste a product link or listing text.

Availability of custom MCP servers depends on your ChatGPT plan and workspace policy. All tools are read-only, and `search`/`fetch` are provided for read-only/deep-research modes. For the public directory, the plugin is submitted as a **no-auth** connector, because public ChatGPT submissions accept OAuth or no authentication only (no API keys or bearer tokens). Optional API keys are server-side environment variables.

### Build the distribution packages

```bash
npm ci && npm run build
npm run build:mcpb        # -> dist-packages/gadget-security-check.mcpb            (Claude Desktop)
npm run build:chatgpt     # -> dist-packages/gadget-security-check-chatgpt-plugin.zip   (ChatGPT / Codex directory)
```

Full step-by-step submission instructions, with exact commands, are in [docs/PUBLISHING.md](docs/PUBLISHING.md).

## Development

```bash
npm ci
npm run build
npm test            # smoke (stdio, live sources, real AliExpress URL) + HTTP transport + UI render
npm run test:http   # HTTP transport only (used in CI)
node scripts/remote-check.mjs https://gadget-security-check.vercel.app/mcp
```

Layout:

| Path | Contents |
|---|---|
| `src/mcp.ts` | Tools, UI resource and server factory |
| `src/server.ts` | Entry point (stdio / `--http`) |
| `src/http.ts` | Streamable HTTP, `/health`, limits |
| `src/scoring.ts` | Scoring engine |
| `src/heuristics.ts` | Rule data |
| `src/vulnSearch.ts` | NVD / CIRCL / GitHub / KEV clients |
| `src/fetchProduct.ts`, `src/headless.ts`, `src/aliexpressApi.ts` | Product fetching |
| `src/ui.ts` | MCP Apps + MCP-UI cards |

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Limitations & ethics

- This is a **heuristic estimate, not a penetration test**. No device is inspected. A high score means "products like this have a documented history of serious issues", not "this unit is backdoored".
- CVE matching is by keyword, so it is evidence about a **vendor or component family**, not proof about the exact firmware being sold.
- AliExpress anti-bot protection may block fetching. The Affiliate API is the reliable path. The headless path only reads public product pages; it does not solve captchas or bypass logins.
- Respect marketplace terms of service and API rate limits. Don't use this to defame sellers. Report vulnerabilities to vendors and CERTs responsibly.
- The Affiliate API integration follows the documented signing scheme but has not been tested with real keys.

## Privacy

No accounts, no cookies, no personal data stored. See the [Privacy Policy](PRIVACY.md) for exactly what the server processes and which public services it calls.

## License

[MIT](LICENSE) © 2026 Moshe Haim Makies. The research sources cited in RESEARCH.md belong to their respective authors.
