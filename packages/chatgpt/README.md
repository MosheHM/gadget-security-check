# ChatGPT / Codex plugin package

This folder is a portable [Agent Plugins](https://agent-plugins.org) package for the universal ChatGPT + Codex plugin directory.

| File | Purpose |
|---|---|
| `plugin.json` | Portable plugin manifest (Agent Plugins schema 1.0.0), with OpenAI presentation metadata under `extensions.com.openai.interface` |
| `mcp.json` | Exactly one remote MCP server: `https://aliexpress-security-mcp.vercel.app/mcp`, Streamable HTTP, `auth.type: "none"` (no sign-in) |
| `skills/product-security-check/SKILL.md` | Agent Skill: when and how to use the scorer (copy of [`skill/product-security-check/SKILL.md`](../../skill/product-security-check/SKILL.md)) |
| `assets/icon.png` | 512x512 square icon |

Build the submission ZIP from the repository root:

```bash
npm run build:chatgpt     # -> dist-packages/aliexpress-security-chatgpt-plugin.zip
```

The ZIP has `plugin.json` at its root (no wrapper folder). See [docs/PUBLISHING.md](../../docs/PUBLISHING.md#4-chatgpt--codex-universal-plugin-directory) for Developer-Mode testing, domain verification and public submission.
