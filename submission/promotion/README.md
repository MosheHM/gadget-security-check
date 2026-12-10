# Gadget Security Check: ecosystem coverage and promotion plan (10 Dec 2026)

Nothing in this folder has been posted, submitted or opened as a PR. Everything here is a draft that needs Mosh's approval, and most steps need his own accounts.

## 1. Coverage matrix

Legend: ✅ supported today / ➕ added in v0.5.0 / 👤 needs Mosh's account or a submission / ⏸ deferred or not applicable

| Platform / channel | Status | How |
|---|---|---|
| Claude Desktop / claude.ai / Cowork | ✅ 👤 | Custom connector (URL) works; `.mcpb` bundle exists; **directory submission pending (Mosh)** |
| Claude Code | ✅ ➕ | `claude mcp add --transport http ...`; plugin marketplace exists |
| ChatGPT | ✅ 👤 | Custom MCP server works; **directory submission pending (Mosh)** |
| Cursor | ➕ | One-click deeplink + README button + config snippet |
| VS Code + GitHub Copilot | ➕ | One-click `vscode.dev/redirect/mcp/install` link (Stable + Insiders), `.vscode/mcp.json` snippet. The in-editor MCP gallery is fed by the official registry (already published) |
| GitHub Copilot CLI | ➕ | `~/.copilot/mcp-config.json` snippet |
| Windsurf | ➕ | `serverUrl` snippet (no official one-click link) |
| Zed | ➕ | `context_servers` snippet (Zed is moving to the official registry, which we are in) |
| Cline | ➕ 👤 | Snippet; Marketplace needs a GitHub issue (prepared) |
| Continue | ➕ | YAML snippet |
| Goose | ➕ | One-click `goose://` link + YAML |
| LM Studio | ➕ | One-click link |
| Gemini CLI | ➕ | `gemini-extension.json` + `GEMINI.md`; topic `gemini-cli-extension` set so the gallery indexes it; `gemini extensions install <repo>` |
| Codex CLI | ✅ ➕ | `codex mcp add --url`; ChatGPT/Codex plugin ZIP prepared (submission pending) |
| Antigravity | ➕ | `serverUrl` snippet |
| JetBrains AI Assistant | ➕ | JSON paste snippet |
| Amazon Q / Kiro | ➕ 👤 | One-click Add-to-Kiro link; registry form prepared |
| Microsoft Copilot Studio | ➕ | MCP wizard steps in docs; the OpenAPI 3.0 file also works for a custom connector |
| Docker | ➕ 👤 | Dockerfile + compose; GHCR publish workflow runs on `v*` tags (no tag pushed yet); catalog PR prepared |
| Smithery | ⏸ | Skipped on purpose: hosting/CLI/accounts shut down 31 Oct 2026, so `smithery.yaml` is obsolete |
| Glama | ✅ ➕ 👤 | Already listed (auto-ingest); `glama.json` added; **Mosh must click Claim** |
| PulseMCP | ✅ | Auto-ingests the official registry; verify in a week |
| Official MCP Registry | ✅ 👤 | Live as v0.4.0; `server.json` is v0.5.0 with icon, **republish needs Mosh's login** |
| mcp.so | 👤 | Free comment path or $39 form; nothing posted, no payment |
| LobeHub | 👤 | Submit form (prepared notes) |
| npm / `npx` | ➕ 👤 | Package is npx-ready and tested from a packed tarball over stdio; **not published: needs Mosh's npm account** (name is free) |
| PyPI | ⏸ | Not needed for a TypeScript server |
| A2A agent card | ⏸ | Not a task-taking agent; a card without a real A2A endpoint would mislead |
| OpenAPI / function calling (OpenAI, LangChain, LlamaIndex, CrewAI, Vercel AI SDK, Copilot Studio) | ➕ | `GET /openapi.json` (valid OpenAPI 3.0.3) + `POST /v1/<tool>`; framework MCP-adapter snippets in `docs/INSTALL.md` |
| Agent skills marketplaces (skills.sh / `npx skills add`, Gemini skills) | ➕ | Skill moved to `skills/product-security-check/` so repo-level discovery works |

## 2. Prioritized submission list

| # | Target | Effort | Reach | Method and prepared text |
|---|---|---|---|---|
| 1 | Glama claim | 2 min | High (feeds punkpeye list) | [glama-and-pulsemcp.md](directories/glama-and-pulsemcp.md) |
| 2 | punkpeye/awesome-mcp-servers | 10 min | Very high | [punkpeye-awesome-mcp-servers.md](directories/punkpeye-awesome-mcp-servers.md) (PR line ready) |
| 3 | Show HN | 15 min + replies | Very high | [show-hn.md](show-hn.md) |
| 4 | X post + thread, LinkedIn (he + en) | 10 min | High | [x.md](x.md), [linkedin-en.md](linkedin-en.md), [linkedin-he.md](linkedin-he.md) |
| 5 | npm publish + registry republish | 10 min | High (unlocks `npx` everywhere) | `npm login && npm publish`, then `mcp-publisher publish`; see [kiro-and-others.md](directories/kiro-and-others.md) |
| 6 | mcpservers.org (wong2 list) | 5 min | Medium-high | [mcpservers-org-wong2.md](directories/mcpservers-org-wong2.md) (form fields) |
| 7 | Reddit r/mcp, then r/ClaudeAI | 10 min | Medium-high | [reddit.md](reddit.md) |
| 8 | Docker MCP Catalog PR | 15 min | Medium | [docker-mcp-registry.md](directories/docker-mcp-registry.md) + files |
| 9 | appcypher/awesome-mcp-servers | 10 min | Medium | [appcypher-awesome-mcp-servers.md](directories/appcypher-awesome-mcp-servers.md) |
| 10 | dev.to article | 15 min | Medium | [devto.md](devto.md) |
| 11 | Cline Marketplace issue (test in Cline first) | 20 min | Medium | [cline-marketplace.md](directories/cline-marketplace.md) |
| 12 | Product Hunt | 1 h + launch day | Medium for a dev tool | [product-hunt.md](directories/product-hunt.md) |
| 13 | Kiro registry, LobeHub, mcp.so (free path) | 5 min each | Low-medium | [kiro-and-others.md](directories/kiro-and-others.md) |
| 14 | r/netsec, r/homeautomation | skip unless rules allow | Risky | [reddit.md](reddit.md) |
| not a target | modelcontextprotocol/servers | none | | The list no longer takes community entries; the Registry listing replaces it ([note](directories/modelcontextprotocol-servers.md)) |

Also ready: 30-second demo script ([video-script.md](video-script.md)).

## 3. The 3-5 actions with the most visibility for the least effort

1. **Claim the Glama listing (2 min), then open the punkpeye/awesome-mcp-servers PR (10 min).** The biggest MCP list; Glama is also its required backlink, and the README already carries the Glama card.
2. **Show HN (Tue-Thu, about 15:00-17:00 Israel time).** One link that works with no sign-up, and honest limits in the first comment. Best single burst of traffic.
3. **X post + LinkedIn in English and Hebrew, with the score-card screenshot or the 30-second video.** Ten minutes, and reaches Mosh's own network. Post the day of Show HN.
4. **Publish to npm and republish `server.json` (v0.5.0).** About 10 minutes with Mosh's npm account. Makes `npx -y gadget-security-check` work for every client, and refreshes the registry/PulseMCP/Glama entries with the new name, icon and description.
5. **mcpservers.org form (5 min).** Another large list, no PR needed.

Do 1 first (it unblocks the PR), then 4, then 2 and 3 together on launch day.

## 4. Notes

- The ChatGPT and Claude directory submissions are untouched and still waiting on Mosh. In posts, say "works as a custom connector", never "in the Claude/ChatGPT directory".
- Every post should repeat the honest limit: heuristic estimate from public listing text, not a lab test; not affiliated with any store.
- Subreddit and site rules change; re-read them before posting. I could not verify the current rules of r/mcp, r/ClaudeAI, r/netsec and r/homeautomation.
