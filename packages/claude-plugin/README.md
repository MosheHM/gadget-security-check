# Gadget Security Check (Claude plugin)

This plugin checks whether a consumer electronics or IoT gadget from a shop such as AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or a similar marketplace is likely to be a security or privacy risk. Examples are IP cameras, baby monitors, CarPlay/Android Auto dongles, GPS trackers, TV boxes, smart locks and Bluetooth speakers. It bundles two parts:

- **Connector**: the hosted remote MCP server `https://gadget-security-check.vercel.app/mcp` (Streamable HTTP, no authentication). It exposes `score_product`, which returns a 0-100 risk score and an MCP Apps score card, plus `search_vulnerabilities`, `search`/`fetch` (live CVE and advisory lookup in NVD, CIRCL, GitHub Security Advisories and CISA KEV), `server_status` and `list_heuristics`. All tools are read-only.
- **Skill**: [`skills/product-security-check/SKILL.md`](skills/product-security-check/SKILL.md) tells Claude when to use the connector (the user shares a product link or asks whether a device is safe) and how to present the result.

## How to use it

Paste a product link or listing text and ask "Is this safe?" Claude calls `score_product`, optionally cross-references the brand or model with `search_vulnerabilities`, and summarizes the score, the main risk signals and practical mitigations.

## Install from the marketplace (Claude Code)

```
/plugin install gadget-security-check --marketplace MosheHM/gadget-security-check
```

## Data

The connector receives only the product URL or the listing text you provide. It fetches public product pages and public vulnerability databases. It does not require an account and does not store personal data.

The result is a heuristic estimate based on listing text and public CVE data, not a penetration test.

Independent project: not affiliated with, endorsed by or sponsored by AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or any other store or brand.

License: MIT.

## Privacy

The hosted connector processes only the product URL or listing text sent in a tool call. It fetches public product pages and public vulnerability databases (NVD, CIRCL, GitHub Security Advisories, CISA KEV). It requires no user account, sets no cookies and stores no personal data. Full policy: [PRIVACY.md](../../PRIVACY.md). For security reports see [SECURITY.md](../../SECURITY.md).
