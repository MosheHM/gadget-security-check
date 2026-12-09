# ChatGPT directory submission: field values

Source of truth: [`packages/chatgpt/plugin.json`](../../packages/chatgpt/plugin.json). Most fields are imported from the ZIP and are read-only in the dashboard; this file lists them so they can be checked or pasted where the dashboard asks.

ZIP to upload: [`gadget-security-check-chatgpt-plugin.zip`](gadget-security-check-chatgpt-plugin.zip) (rebuild with `npm run build:chatgpt`).

## Package

| Field | Value |
|---|---|
| name (permanent id) | `gadget-security-check` |
| version | `0.4.0` |
| MCP server URL | `https://gadget-security-check.vercel.app/mcp` |
| Transport | Streamable HTTP |
| Authentication | None (`auth.type: "none"`) |
| Domain-verification URL | `https://gadget-security-check.vercel.app/.well-known/openai-apps-challenge` |

## Listing

| Field | Limit | Value |
|---|---|---|
| Display name | 30 | Gadget Security Check (21) |
| Short description (subtitle) | 30 | Risk scores for IoT gadgets (27) |
| Developer name | 80 | Moshe Haim Makies |
| Category | dashboard list | Security |
| Website URL | HTTPS | https://gadget-security-check.vercel.app |
| Support URL | HTTPS | https://github.com/MosheHM/gadget-security-check/issues |
| Privacy policy URL | HTTPS | https://github.com/MosheHM/gadget-security-check/blob/main/PRIVACY.md |
| Terms of service URL | HTTPS | https://github.com/MosheHM/gadget-security-check/blob/main/TERMS.md |
| Brand color | 2:1 contrast on white | `#047857` (5.5:1) |
| Icon / logo | square, 48px or larger | [`icon.png`](../../packages/chatgpt/assets/icon.png) (512x512 PNG) |

Capabilities:
- Score a product's security risk from a link or pasted listing
- Look up known vulnerabilities for a brand or chipset
- Explain risk signals and mitigations

Default prompts (3 max, 128 chars each):
- Is this baby monitor safe? "1080P WiFi baby monitor, P2P cloud app, no hub needed, night vision" (96)
- Check the security of this wireless CarPlay adapter before I order it. (70)
- What are the most severe known vulnerabilities in Hikvision cameras? (68)

Long description (1300 of 4000 characters):

```text
Check whether a gadget is a security risk before you buy it. Share a product link or paste the listing title and specs, and get a 0-100 risk score for IP cameras, baby monitors, CarPlay adapters, GPS trackers, TV boxes, smart plugs, smart locks, Bluetooth audio and other connected electronics.

Works with product pages and listings from AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish and other shops. When a shop blocks automatic page reads (AliExpress often does), paste the title and specs instead.

You get the score with a confidence level, the product category it detected, the specific risk signals found (for example cloud-only P2P video, default credentials, unsigned firmware updates or an unsupported Android build), practical mitigations, and matching public vulnerabilities from NVD, CIRCL, the GitHub Advisory Database and the CISA Known Exploited Vulnerabilities catalog. You can also look up known vulnerabilities for a brand, chipset or product name.

Results are heuristic estimates based on the listing text and public vulnerability data, not a security audit. Read-only: it never buys anything or signs in to any store. Independent project: not affiliated with, endorsed by or sponsored by AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or any other store or brand.
```

## Review

| Field | Value |
|---|---|
| Commerce | No (`commerce: false`) |
| Commerce description | This plugin does not sell products, process payments or place orders. It only returns read-only security risk estimates. |
| Demo recording URL | **To add**: link to the screen recording made in ChatGPT Developer Mode (see [STEPS.md](STEPS.md)) |
| Reviewer credentials | None needed (no sign-in) |
| Release notes | Initial release: product security risk scores with live CVE matching, vulnerability lookup for brands and chipsets, and an inline score card. |
| Countries | Not restricted (field omitted) |

Test cases: [TEST_CASES.md](TEST_CASES.md) (imported from the ZIP).

Package description (`plugin.json` `description`):

```text
Check whether a gadget or electronics product from AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or any other shop is a security risk before you buy it. Get a 0-100 risk score, risk signals, mitigations and matching public CVEs.
```
