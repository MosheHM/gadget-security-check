# X launch post and thread (draft: do not post without Mosh's approval)

## Launch post (≤280 characters)

```
Before you plug in a $15 camera or CarPlay dongle, ask your AI.

Gadget Security Check: free, open-source MCP server. 0-100 risk score for AliExpress/Amazon/Temu/eBay gadgets + live CVEs (NVD, CISA KEV).

Works in Cursor, VS Code, Claude, Codex:
https://github.com/MosheHM/gadget-security-check
```

Character count: 269 (X counts any URL as 23). Re-check in the composer before posting.
Attach: `examples/screenshot-mcp-apps.png` (the score card) or the 30-second demo video.

## Thread

1/ (the launch post above)

2/ Why: cheap Wi-Fi cameras, baby monitors, doorbells and wireless CarPlay dongles are a top source of real-world IoT compromise. P2P cloud SDKs with hard-coded credentials, unsigned firmware over Wi-Fi, white-label clouds with ~1M devices exposed. Nobody checks before buying.

3/ What it does: paste a product link (or the listing text). You get a 0-100 score (low/medium/high), the documented red flags with mitigations and references, and live CVEs for the brand, chipset and companion app from NVD, CIRCL, GitHub advisories and CISA KEV.

4/ It works inside the agent you already use. Hosted URL, no sign-up, no API key:
https://gadget-security-check.vercel.app/mcp
One-click install for Cursor, VS Code and Kiro; `claude mcp add` / `codex mcp add` / `gemini extensions install` for the CLIs.

5/ Honest limits: it is a heuristic estimate from public listing text and public CVE data, not a lab test. 12 device categories, 21 signals, 44 references so far. Read-only tools, no accounts, no tracking. Not affiliated with any store.

6/ MIT licensed. Issues, new device categories and corrections are very welcome: https://github.com/MosheHM/gadget-security-check
Also in the official MCP Registry and on Glama.
