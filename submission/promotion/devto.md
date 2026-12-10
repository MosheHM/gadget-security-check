---
title: "Is this $15 gadget safe? I built an MCP server that tells your AI assistant"
published: false
description: "An open-source MCP server that scores cheap IoT gadgets for security risk and cross-references live CVEs from NVD, CISA KEV and GitHub."
tags: mcp, security, ai, opensource
cover_image: https://raw.githubusercontent.com/MosheHM/gadget-security-check/main/examples/screenshot-mcp-apps.png
canonical_url: https://github.com/MosheHM/gadget-security-check
---

<!-- Draft: do not publish without Mosh's approval. -->

Cheap Wi-Fi cameras, baby monitors and wireless CarPlay dongles are everywhere on AliExpress, Amazon and Temu, and they keep showing up in security advisories: P2P cloud SDKs with hard-coded credentials, firmware updates with no signature check, white-label clouds shared by a million devices.

Nobody researches a $15 purchase. But your AI assistant can, in a few seconds, if you give it the right tool. That is what **Gadget Security Check** is.

## What it does

Paste a product link (or the listing text) and ask: "Is this safe to plug in?"

```
> Check this: Wireless CarPlay Adapter Android Auto AI Box, US $15.99

Risk: 88/100 (high), confidence medium
- Unauthenticated, unsigned firmware update over Wi-Fi (critical)
- Shared hardcoded Wi-Fi/root credentials across the model family (high)
...
Live CVEs for matched vendor/SDK: ...
```

Under the hood there are six read-only MCP tools: `score_product`, `search_vulnerabilities`, `list_heuristics`, `server_status`, and `search`/`fetch` for ChatGPT.

## How the score works

1. The listing is matched to one of 12 device categories (CarPlay dongles, IP cameras and baby monitors, GPS trackers, smart plugs, USB chargers and so on).
2. Each category has documented red flags with a severity, a mitigation, and references to the research behind it (44 references so far, for example GainSec's CarPlay dongle research and CISA ICSA advisories).
3. Detected chipsets, SDKs and companion apps are cross-referenced against live CVE sources (NVD, CIRCL, GitHub Security Advisories, CISA KEV). Recent or known-exploited CVEs raise the score.

It is a heuristic estimate from public text, not a lab test, and the tool says so in every answer.

## Install in one click

The hosted server is free and needs no key: `https://gadget-security-check.vercel.app/mcp`

```bash
claude mcp add --transport http gadget-security-check https://gadget-security-check.vercel.app/mcp
codex mcp add gadget-security-check --url https://gadget-security-check.vercel.app/mcp
gemini extensions install https://github.com/MosheHM/gadget-security-check
```

There are one-click buttons for Cursor, VS Code, Kiro, Goose and LM Studio in the README, config snippets for Windsurf, Zed, Cline, Continue and JetBrains, and a REST/OpenAPI wrapper (`/openapi.json`) for stacks that do not speak MCP.

## Engineering notes

- Stateless Streamable HTTP, so it runs on Vercel functions and scales horizontally.
- Product URLs go through an SSRF guard: loopback, private, link-local and cloud-metadata ranges are refused, redirects are followed manually and re-checked on every hop.
- The score card is an MCP App (`ui://` resource), so clients that support it render an interactive card.

## Try it and tell me what is missing

The code is MIT licensed: https://github.com/MosheHM/gadget-security-check. The most useful contributions are new device categories and corrections to the red flags. It is independent and not affiliated with any store.
