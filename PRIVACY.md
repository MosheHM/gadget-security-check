# Privacy Policy

_Last updated: 9 December 2026_

This policy covers **Gadget Security Check**: the open-source server in this repository and the hosted endpoint at `https://gadget-security-check.vercel.app/mcp`, operated by Moshe Haim Makies ("the maintainer"). The older host `aliexpress-security-mcp.vercel.app` is an alias of the same deployment, and this policy covers it too. It describes what the code in this repository actually does.

## Summary

- No accounts, sign-in or cookies. The hosted endpoint needs no authentication.
- No personal data is collected, stored, sold or shared by the server.
- The only input is what you send in a tool call: a product URL, pasted listing text, or a search term.

## What the server processes

| Data | Why | Kept? |
|---|---|---|
| Product URL or listing text you send to `score_product` | To fetch the public product page and compute the risk score | Not stored. It is used for that request only and returned in the response. |
| Search terms (brand, model, chipset, SDK) sent to `search_vulnerabilities`, `search` or `fetch`, or derived from the listing | To query public vulnerability databases | Only the resulting public vulnerability records are cached (see below). |
| Client IP address | Per-IP rate limiting (default 60 requests/minute) | Held only in server memory as a one-minute request counter; stale entries are pruned and everything is lost when the instance restarts. It is not written to disk or to the server's logs. |

### Cache

To reduce load on public databases, the server caches **public vulnerability records** (NVD, CIRCL, GitHub Security Advisories and the CISA KEV catalog) for 6 hours by default (12 hours for KEV). The cache lives in memory and in JSON files: on the hosted endpoint in the temporary filesystem (`/tmp`) of the serverless instance, and on self-hosted installs in `cache-data/`. Each file is named by a hash of the search term (for example a brand or model name). Product URLs, listing text and IP addresses are **not** cached.

### Logs

The server writes structured operational logs to stderr: request method, path, status code, duration, a random request ID and error messages. It does not log request bodies or tool arguments (such as product URLs), IP addresses or API keys; secret values are redacted.

## Third-party services the server contacts

| Service | When | What is sent |
|---|---|---|
| The product page you provide (e.g. aliexpress.com, temu.com, amazon.com) | `score_product` with a URL | An HTTP request to that public URL. Only public http(s) addresses on ports 80/443 are fetched; private and internal addresses are blocked. |
| NVD (`services.nvd.nist.gov`, NIST) | Vulnerability lookups | The search term |
| CIRCL Vulnerability-Lookup (`vulnerability.circl.lu`) | Vulnerability lookups | The search term |
| GitHub Security Advisories (`api.github.com`) | Vulnerability lookups | The search term |
| CISA Known Exploited Vulnerabilities catalog (`www.cisa.gov`) | Vulnerability lookups | Nothing user-specific: the public catalog is downloaded |
| AliExpress Open Platform API (`api-sg.aliexpress.com`) | **Self-hosted only**, if the operator configured AliExpress app keys | The product ID from the URL |

These services have their own privacy policies. The hosted endpoint does not run a headless browser and has no AliExpress API keys configured.

## Hosting

The hosted endpoint runs on [Vercel](https://vercel.com). Vercel, as the hosting provider, processes standard request metadata (such as IP address, user agent and request path) in its own platform logs under the [Vercel Privacy Policy](https://vercel.com/legal/privacy-policy). The maintainer does not use this data for tracking or analytics.

## API keys

Optional API keys (NVD, GitHub, AliExpress) are configured only by whoever runs the server, as server-side environment variables. They are never requested from users, never returned in tool output and never logged. If you self-host, you control your own keys, cache and logs.

## Sharing and selling

The maintainer does not sell, rent or share any data, and does not use it for advertising or for training models.

## Children

The service is not directed at children and does not knowingly process children's personal data.

## Changes

Changes to this policy are made in this file and are visible in the repository's commit history.

## Contact

Questions or requests: open an issue at <https://github.com/MosheHM/gadget-security-check/issues>. Report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md).
