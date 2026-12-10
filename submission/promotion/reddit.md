# Reddit posts (drafts: do not post without Mosh's approval)

Before posting, read each subreddit's current rules and flair requirements; I did not verify them. Space the posts out by a day or more and reply to comments.

## r/mcp (best fit; use the "showcase"/project flair if offered)

**Title:** I built an MCP server that scores cheap AliExpress/Amazon/Temu gadgets for security risk, with live CVEs

**Body:**

```
Cheap Wi-Fi cameras, baby monitors, smart plugs and wireless CarPlay dongles keep showing up in
security advisories, so I made an MCP server that checks a product before you buy or plug it in.

- score_product: paste a product URL (or listing text) -> 0-100 risk score, documented red flags
  with mitigations and references, interactive score card (MCP Apps)
- search_vulnerabilities: NVD + CIRCL + GitHub advisories + CISA KEV for a brand/chipset/SDK
- list_heuristics, server_status, plus search/fetch for ChatGPT
- all tools read-only; stateless Streamable HTTP; SSRF guard on product URLs

Hosted and free, no key: https://gadget-security-check.vercel.app/mcp
One-click install for Cursor/VS Code/Kiro/Goose/LM Studio, CLI one-liners for Claude Code, Codex,
Gemini CLI, plus a REST/OpenAPI wrapper for non-MCP stacks.
Repo (MIT): https://github.com/MosheHM/gadget-security-check

It's a heuristic estimate, not a pentest. Feedback welcome, especially on tool descriptions and
which device categories to add.
```

## r/ClaudeAI (use the MCP / "Built with Claude" style flair if available)

**Title:** Free MCP connector: ask Claude "is this gadget safe to buy?" and get a risk score + live CVEs

**Body:** same as above, replacing the install section with:
`claude mcp add --transport http gadget-security-check https://gadget-security-check.vercel.app/mcp`
and "In Claude Desktop/claude.ai: Settings → Connectors → Add custom connector → the URL above."
(Do not claim it is in the Claude directory; that submission is still pending.)

## r/netsec (technical content only; self-promotion is tightly policed)

Only post if you can lead with a technical write-up rather than the tool: for example the dev.to article's section on how the heuristics are derived from published research (GainSec CarPlay dongle findings, ThroughTek Kalay, Meari/CloudEdge, CISA ICSA advisories). Link the write-up, not the repo. Otherwise skip.

## r/homeautomation (check rules first; many subs ban tool promotion)

If self-promotion is not allowed, skip it. If allowed, a short post: "Before you add a $12 smart plug or camera to your network: a free checker that scores the listing and pulls live CVEs" with the hosted URL and the honest-limits sentence. Never post a bare link.
