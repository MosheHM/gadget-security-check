# ChatGPT / Codex plugin package

This folder is a portable [Agent Plugins](https://agent-plugins.org) package for the universal ChatGPT + Codex plugin directory.

| File | Purpose |
|---|---|
| `plugin.json` | Portable plugin manifest (Agent Plugins schema 1.0.0), with OpenAI presentation metadata under `extensions.com.openai.interface` |
| `mcp.json` | Exactly one remote MCP server: `https://aliexpress-security-mcp.vercel.app/mcp`, Streamable HTTP, `auth.type: "none"` (no sign-in) |
| `skills/product-security-check/SKILL.md` | Agent Skill: when and how to use the scorer (copy of [`skill/product-security-check/SKILL.md`](../../skill/product-security-check/SKILL.md)) |
| `assets/icon.png` | 512x512 square icon |

Submission field values, review test cases and screenshots: [`submission/chatgpt/`](../../submission/chatgpt/).

Build the submission ZIP from the repository root:

```bash
npm run build:chatgpt     # -> dist-packages/gadget-security-check-chatgpt-plugin.zip
```

The ZIP has `plugin.json` at its root (no wrapper folder); this README is left out. The build script also checks the OpenAI submission limits (listing lengths, the four HTTPS URLs, 5 positive and 3 negative review cases).

The listing name is **Gadget Security Check** (`gadget-security-check`): a neutral name, because marketplace trademarks in a directory name can read as an affiliation. Review test cases, commerce and release notes are in `plugin.json` under `extensions.com.openai.review` / `publication`. The demo video URL is added in the dashboard (or as `review.demo_recording_url`) once it is recorded. See [docs/PUBLISHING.md](../../docs/PUBLISHING.md#4-chatgpt--codex-universal-plugin-directory) for Developer-Mode testing, domain verification and public submission.
