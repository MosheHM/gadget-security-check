/**
 * Real data for the hero demo, captured on 2026-12-10 from the live server
 * (https://gadget-security-check.vercel.app):
 *   POST /v1/score_product         -> score 74, band "high", confidence "medium"
 *   POST /v1/search_vulnerabilities {"query":"carlinkit"} -> CVE-2025-2764 / -2765
 * The listing text is the CarPlay example used by our production checks.
 */
export const DEMO = {
  listing: {
    url: "shop.example/item/1005006412",
    title: "Wireless CarPlay Android Auto adapter, plug and play, 5.8GHz WiFi + Bluetooth, online firmware upgrade via app",
    price: "US $15.99",
    category: "Wireless CarPlay / Android Auto adapter",
  },
  score: 74,
  band: "high" as const,
  confidence: "medium",
  // Titles are the scorer's own issue titles (shortened only where noted in `short`).
  signals: [
    { severity: "critical" as const, title: "Unauthenticated, unsigned firmware update over Wi-Fi", cve: "CVE-2025-2764", cveNote: "CarlinKit CPC200" },
    { severity: "high" as const, title: "Shared hardcoded Wi-Fi/root credentials across the model family", cve: "CVE-2025-2765", cveNote: "CarlinKit CPC200" },
    { severity: "high" as const, title: "CarPlay/AirPlay SDK RCE (AirBorne) unlikely to be patched", cve: "CVE-2025-24132", cveNote: "AirPlay SDK" },
    { severity: "medium" as const, title: "Hardcoded cloud (Alibaba/Aliyun) credentials and log uploads", cve: null, cveNote: "" },
  ],
  mitigation: "Treat the dongle's Wi-Fi as hostile; prefer a wired USB connection; unplug when parked.",
  liveSources: "NVD · CIRCL · GitHub · CISA KEV",
};

export type Severity = "critical" | "high" | "medium" | "low";
