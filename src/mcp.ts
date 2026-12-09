/**
 * MCP server factory: registers the tools, the MCP Apps UI resource and the legacy MCP-UI fallback.
 * Transport-agnostic, used by both stdio (src/server.ts) and Streamable HTTP (src/http.ts).
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAppResource, registerAppTool, getUiCapability, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { createUIResource } from "@mcp-ui/server";
import { z } from "zod";
import { cfg, capabilities } from "./config.js";
import { fetchProductFull, inferFromUrl, type FetchResult, type ProductInfo } from "./fetchProduct.js";
import { score, toMarkdown, applyLiveCves } from "./scoring.js";
import { searchVulnerabilities, vulnMarkdown } from "./vulnSearch.js";
import { findChrome } from "./headless.js";
import { mcpAppTemplateHtml, legacyCardHtml } from "./ui.js";
import { BANDS, CATEGORIES, SIGNALS, REFERENCES } from "./heuristics.js";
import { VERSION, SERVER_NAME } from "./version.js";

export const CARD_URI = "ui://gadget-security/score-card";

function parseSpecs(s: Record<string, string> | string | undefined): Record<string, string> {
  if (!s) return {};
  if (typeof s !== "string") return s;
  const out: Record<string, string> = {};
  for (const line of s.split(/\r?\n|;/)) {
    const m = line.match(/^\s*([^:=]{1,80})[:=]\s*(.+)$/);
    if (m) out[m[1].trim()] = m[2].trim();
    else if (line.trim()) out[`note${Object.keys(out).length}`] = line.trim();
  }
  return out;
}

const CVE_RX = /^(CVE-\d{4}-\d{4,}|GHSA(-[23456789cfghjmpqrvwx]{4}){3})$/i;

/**
 * UI resource metadata. The card is fully self-contained (inlined script and styles, no network
 * requests), so the CSP allowlists are empty. `domain` is required by ChatGPT for plugin review.
 */
export const CARD_RESOURCE_META = {
  ui: { prefersBorder: true, domain: cfg.uiDomain, csp: { connectDomains: [] as string[], resourceDomains: [] as string[] } },
  "openai/widgetDescription": "Security risk score card: 0-100 score, risk band, detected category, risk signals with mitigations, and matching CVEs.",
};

export function createServer(opts: { transport: "stdio" | "http" } = { transport: "stdio" }): McpServer {
  /** auto = embed legacy MCP-UI resource only when the client doesn't advertise MCP Apps. */
  const LEGACY_UI = cfg.legacyUi;
  const server = new McpServer(
    { name: SERVER_NAME, version: VERSION, title: "Gadget Security Check" },
    { instructions: "Use score_product for a product link (AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or any shop) or pasted listing details; use search_vulnerabilities for CVEs of a brand/chipset/SDK. Results are heuristic estimates, not a pentest." },
  );

  // 1) MCP Apps UI template resource
  registerAppResource(server, "Security score card", CARD_URI, { description: "Interactive security risk score card", mimeType: RESOURCE_MIME_TYPE }, async () => ({
    contents: [{ uri: CARD_URI, mimeType: RESOURCE_MIME_TYPE, text: mcpAppTemplateHtml(), _meta: CARD_RESOURCE_META }],
  }));

  const inputShape = {
    url: z.string().optional().describe("Product URL (AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish, or any shop)."),
    title: z.string().optional().describe("Fallback: product title pasted from the page."),
    description: z.string().optional().describe("Fallback: description / bullet points."),
    category: z.string().optional().describe("Fallback: category, e.g. 'IP camera', 'CarPlay adapter'."),
    specs: z.union([z.record(z.string(), z.string()), z.string()]).optional().describe("Fallback: specs as object or 'Key: Value' lines."),
    brand: z.string().optional(),
    seller: z.string().optional().describe("Store / seller name."),
    sellerRating: z.number().min(0).max(5).optional().describe("Store rating normalised to 0–5."),
    price: z.string().optional().describe("Price with currency, e.g. 'US $9.99'."),
    appName: z.string().optional().describe("Companion app named in the listing (e.g. 'CamHi', 'Smart Life')."),
    fetch: z.boolean().optional().describe("Fetch the URL (default true): affiliate API if configured, HTTP, then headless Chrome. Set false to score only pasted details."),
    live: z.boolean().optional().describe("Cross-reference detected chipsets/SDKs/apps/brand against live CVE sources (default true). Fresh CVEs raise the score."),
  };

  registerAppTool(
    server,
    "score_product",
    {
      title: "Score product security risk",
      description:
        "Estimate the security risk (0–100, low/medium/high) of a consumer electronics / IoT product from a product link on AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish or another shop (or pasted listing details). " +
          "Pulls the full listing (title, description, all specs, seller, price) via the AliExpress Affiliate API when configured, plain HTTP, or headless Chrome (local only). AliExpress may block scraping; pasted title/specs are then used as fallback. Only public http(s) URLs are fetched. " +
        "Returns documented red flags (default creds, unsigned firmware, P2P cloud, BADBOX, etc.) with mitigations and references, and cross-references detected chipsets/SDKs/apps against live CVE sources. Heuristic, not a pentest.",
      inputSchema: inputShape,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
      _meta: { ui: { resourceUri: CARD_URI } },
    },
    async (args) => {
      if (!args.url && !args.title && !args.description) {
        return { isError: true, content: [{ type: "text", text: "Provide `url` and/or pasted details (`title`, `description`, `specs`)." }] };
      }
      const userSupplied = !!(args.title || args.description || args.specs || args.category);
      let fr: FetchResult;
      if (args.url && args.fetch !== false) fr = await fetchProductFull(args.url);
      else fr = { status: "skipped", note: args.url ? "Fetch disabled" : "No URL", product: args.url ? inferFromUrl(args.url) : { specs: {} } };
      if (fr.status === "blocked" && /SSRF guard/.test(fr.note ?? "") && !userSupplied) {
        // Private / reserved addresses (routers, LAN devices, cloud metadata) are never read or scanned.
        return {
          isError: true,
          content: [{ type: "text", text: `This URL can't be checked: ${fr.note}. This tool only reads public product pages; it does not scan routers, home networks or other private addresses. Share a public product link or paste the product title and specs instead.` }],
        };
      }

      // Merge: user-supplied details override fetched ones.
      const p: ProductInfo = { ...fr.product, specs: { ...fr.product.specs, ...parseSpecs(args.specs) } };
      for (const k of ["title", "description", "category", "brand", "seller", "price", "appName"] as const) if (args[k]) p[k] = args[k];
      if (args.sellerRating !== undefined) p.sellerRating = args.sellerRating;
      if (args.price) {
        const m = args.price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
        if (m && /\$|USD/i.test(args.price)) p.priceUsd = parseFloat(m[1]);
      }
      const result = await applyLiveCves(score({ ...fr, product: p }, { userSupplied }), { brand: p.brand, enabled: args.live !== false && cfg.liveCve === "on" });
      (result as any).fetch.attempts = fr.attempts;
      (result as any).fetch.method = fr.method;
      const md = toMarkdown(result);

      const content: any[] = [{ type: "text", text: md }];
      const uiCap = getUiCapability(server.server.getClientCapabilities());
      const hostSupportsApps = !!uiCap?.mimeTypes?.includes(RESOURCE_MIME_TYPE);
      if (LEGACY_UI === "always" || (LEGACY_UI === "auto" && !hostSupportsApps)) {
        const id = (p.itemId ?? Date.now().toString(36)).replace(/[^a-z0-9]/gi, "");
        content.push(
          createUIResource({
            uri: `ui://gadget-security/score-card/${id}`,
            content: { type: "rawHtml", htmlString: legacyCardHtml(result) },
            encoding: "text",
            uiMetadata: { "preferred-frame-size": ["760px", "640px"] },
            embeddedResourceProps: { annotations: { audience: ["user"] } },
          }),
        );
      }
      return { content, structuredContent: result as unknown as Record<string, unknown> };
    },
  );

  server.registerTool(
    "search_vulnerabilities",
    {
      title: "Search live vulnerabilities (CVE / advisories)",
      description:
        "Search NVD 2.0, CIRCL Vulnerability-Lookup, GitHub Security Advisories and the CISA KEV catalog for a brand, model, chipset, SDK/library or keyword. " +
        "Returns CVE id, severity/CVSS, published/modified dates, summary, link and KEV (known-exploited) status, sorted by recency or severity. Sources degrade independently.",
      inputSchema: {
        query: z.string().min(2).describe("e.g. 'Hikvision', 'iLnkP2P', 'ThroughTek Kalay', 'Allwinner', 'EseeCloud', 'TTLock'"),
        limit: z.number().int().min(1).max(100).optional().describe("Max results (default 20)."),
        sinceDays: z.number().int().min(1).max(36500).optional().describe("Only CVEs published in the last N days."),
        sort: z.enum(["recent", "severity"]).optional().describe("Default 'recent' (newest first, then severity)."),
        minSeverity: z.enum(["low", "medium", "high", "critical"]).optional(),
        sources: z.array(z.enum(["nvd", "circl", "github", "kev"])).optional().describe("Default: all."),
      },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async (args) => {
      const r = await searchVulnerabilities(args.query, { limit: args.limit ?? 20, sinceDays: args.sinceDays, sort: args.sort, minSeverity: args.minSeverity, sources: args.sources });
      return { content: [{ type: "text", text: vulnMarkdown(r) }], structuredContent: r as unknown as Record<string, unknown> };
    },
  );

  server.registerTool(
    "server_status",
    {
      title: "Server capabilities",
      description: "Which optional capabilities are configured on the server (API keys present: yes/no — values are never shown), headless browser availability.",
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async () => {
      const st = { version: VERSION, transport: opts.transport, ...capabilities(), chromeFound: !!findChrome(), legacyUi: LEGACY_UI };
      return { content: [{ type: "text", text: JSON.stringify(st, null, 2) }], structuredContent: st };
    },
  );

  server.registerTool(
    "list_heuristics",
    {
      title: "List scoring heuristics",
      description: "Show the categories, signals, weights and references used by score_product (edit src/heuristics.ts to tune).",
      inputSchema: {},
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async () => {
      const data = {
        bands: BANDS,
        categories: CATEGORIES.map((c) => ({ id: c.id, label: c.label, baseScore: c.baseScore, keywords: c.keywords, issues: c.issues.map((i) => i.id) })),
        signals: SIGNALS.map((s) => ({ id: s.id, weight: s.weight, patterns: s.patterns, categories: s.categories })),
        references: REFERENCES,
      };
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }], structuredContent: data as unknown as Record<string, unknown> };
    },
  );

  // ChatGPT "search"/"fetch" compatibility tools (OpenAI connector/deep-research convention).
  server.registerTool(
    "search",
    {
      title: "Search vulnerabilities (search/fetch convention)",
      description: "Search CVE/GHSA advisories for a brand, model, chipset or SDK. Returns {results:[{id,title,url}]} as JSON text; use fetch(id) for details.",
      inputSchema: { query: z.string().min(2).describe("Brand, model, chipset, SDK or keyword") },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ query }) => {
      const r = await searchVulnerabilities(query, { limit: 20 });
      const results = r.results.map((x) => ({ id: x.id, title: `${x.id} [${x.severity}${x.cvss ? ` ${x.cvss}` : ""}${x.kev ? ", KEV" : ""}] ${(x.summary ?? "").slice(0, 140)}`, url: x.url }));
      return { content: [{ type: "text", text: JSON.stringify({ results }) }], structuredContent: { results } };
    },
  );
  server.registerTool(
    "fetch",
    {
      title: "Fetch one vulnerability record",
      description: "Fetch a CVE or GHSA record by id (as returned by search). Returns {id,title,text,url,metadata} as JSON text.",
      inputSchema: { id: z.string().describe("e.g. CVE-2021-28372") },
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ id }) => {
      const key = id.trim().toUpperCase();
      if (!CVE_RX.test(key)) return { isError: true, content: [{ type: "text", text: "id must be a CVE-YYYY-NNNN or GHSA-xxxx-xxxx-xxxx identifier" }] };
      const r = await searchVulnerabilities(key, { limit: 50 });
      const x = r.results.find((v) => v.id.toUpperCase() === key || v.aliases?.some((a) => a.toUpperCase() === key));
      if (!x) return { isError: true, content: [{ type: "text", text: `No record found for ${key} (sources: ${r.sources.map((s) => `${s.source}=${s.status}`).join(", ")})` }] };
      const doc = {
        id: x.id,
        title: `${x.id} (${x.severity}${x.cvss ? ` CVSS ${x.cvss}` : ""})`,
        text: [x.summary, x.kev ? "Listed in CISA Known Exploited Vulnerabilities." : "", x.references?.length ? `References:\n${x.references.slice(0, 15).join("\n")}` : ""].filter(Boolean).join("\n\n"),
        url: x.url,
        metadata: { severity: x.severity, cvss: x.cvss, published: x.published, modified: x.modified, kev: !!x.kev, sources: x.sources },
      };
      return { content: [{ type: "text", text: JSON.stringify(doc) }], structuredContent: doc as unknown as Record<string, unknown> };
    },
  );

  return server;
}
