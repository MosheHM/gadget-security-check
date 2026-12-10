# Gadget Security Check

Use the `gadget-security-check` MCP tools when the user asks whether a consumer gadget is safe to buy or use
(IP cameras, smart plugs, routers, baby monitors, trackers, smart watches, e-bikes and similar), or asks about
known vulnerabilities (CVEs) for a brand or product.

- `score_product`: paste a product URL (AliExpress, Amazon, Temu, eBay, Shein, Banggood and others) or a title and
  description. Returns a 0-100 risk score, a band, the reasons, and live CVEs for the brand.
- `search_vulnerabilities`: search NVD, CIRCL, GitHub advisories and CISA KEV for a vendor or product.
- `list_heuristics`: shows what the scorer looks for. `server_status`: which data sources are live.

Tell the user the score is a heuristic estimate from public listing text and public CVE data, not a lab test. Lead
with the band and the top two or three reasons, then the CVEs, then practical steps (change default passwords,
isolate on a guest network, update firmware, or choose another product).
