# Show HN (draft: do not post without Mosh's approval)

Rules to remember: post from Mosh's own HN account, link to the GitHub repo (or the live page), no upvote requests, answer every comment in the first hours. Best window: Tuesday-Thursday, about 08:00-10:00 US Eastern (15:00-17:00 Israel).

## Title (≤80 characters)

```
Show HN: Gadget Security Check – MCP server that scores cheap gadgets for risk
```

## URL

`https://github.com/MosheHM/gadget-security-check`

## First comment (post immediately after submitting)

```
Hi HN, I'm Moshe. I kept seeing $15 cameras, baby monitors and wireless CarPlay dongles
show up in security advisories (P2P cloud SDKs with hard-coded credentials, unsigned
firmware updates over Wi-Fi, white-label clouds shared by ~1M devices), and nobody checks
before buying. This is an MCP server so your AI assistant can check for you.

You give it a product URL (AliExpress, Amazon, Temu, eBay, Shein, ...) or pasted listing
text. It returns a 0-100 risk score, the documented red flags with mitigations and
references, and live CVEs for the brand/chipset/app from NVD, CIRCL, GitHub advisories and
CISA KEV.

How it works: a keyword/category heuristic engine (12 device categories, 21 signals, 44
references, all in one editable file) picks the red flags; detected chipsets, SDKs and
apps are then cross-referenced against live CVE sources, and recent or known-exploited
CVEs raise the score. It is explicitly a heuristic estimate from public listing text, not
a pentest, and the output says so.

Try it with no install, no key, no account:
  claude mcp add --transport http gadget-security-check https://gadget-security-check.vercel.app/mcp
or curl the REST wrapper:
  curl -X POST https://gadget-security-check.vercel.app/v1/score_product -H 'content-type: application/json' -d '{"title":"Mini WiFi IP camera P2P 1080p"}'

Details that might interest you: the server is stateless Streamable HTTP on Vercel
functions; product URLs go through an SSRF guard (private/link-local ranges refused,
redirects re-checked per hop); the score card is rendered with MCP Apps. MIT licensed.
Not affiliated with any store.

Known limits: AliExpress often serves a bot check to the hosted instance, so pasted
title/specs work best there; the heuristics are only as good as the research behind them.
I'd love corrections and device categories to add.
```
