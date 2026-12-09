// Smoke test: spawns the server over stdio and calls the tools like an MCP host would.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { writeFileSync, mkdirSync } from "node:fs";
import dotenv from "dotenv";
dotenv.config({ path: new URL("../.env", import.meta.url).pathname, quiet: true });

const OUT = new URL("../examples/", import.meta.url);
mkdirSync(OUT, { recursive: true });
let failures = 0;
const LONG = { timeout: 400000 };
const REAL_URL = "https://www.aliexpress.com/item/1005008248173007.html";
const allText = [];
const check = (cond, msg) => { console.log(`${cond ? "PASS" : "FAIL"} ${msg}`); if (!cond) failures++; };

async function connect(withApps) {
  const capabilities = withApps ? { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } } : {};
  const client = new Client({ name: withApps ? "smoke-apps-host" : "smoke-plain-host", version: "1.0.0" }, { capabilities });
  await client.connect(new StdioClientTransport({ command: "node", args: ["dist/server.js"], stderr: "inherit" }));
  return client;
}

function summarize(name, res) {
  const sc = res.structuredContent;
  allText.push(JSON.stringify(res));
  const kinds = res.content.map((c) => c.type + (c.resource ? `(${c.resource.mimeType}, ${c.resource.uri})` : ""));
  console.log(`\n=== ${name} ===\nscore=${sc?.score} band=${sc?.band} confidence=${sc?.confidence} category=${sc?.category?.id} fetch=${sc?.fetch?.status} (${sc?.fetch?.note})`);
  console.log("content blocks:", kinds.join(", "));
  console.log("issues:", sc?.issues?.map((i) => `[${i.severity}] ${i.title}`).join("\n        "));
  writeFileSync(new URL(`${name}.json`, OUT), JSON.stringify(res, null, 2));
  return sc;
}

// --- Host WITHOUT MCP Apps (plain / legacy MCP-UI host) ---
const plain = await connect(false);
const tools = await plain.listTools();
const st = tools.tools.find((t) => t.name === "score_product");
check(!!st, "score_product is listed");
check(st?._meta?.ui?.resourceUri === "ui://gadget-security/score-card", "tool _meta.ui.resourceUri points at the UI template");

check(tools.tools.some((t) => t.name === "search_vulnerabilities"), "search_vulnerabilities is listed");

// --- Live vulnerability search (real network) ---
for (const [i, q] of [["5", "iLnkP2P"], ["6", "Hikvision"]]) {
  const t0 = Date.now();
  const v = await plain.callTool({ name: "search_vulnerabilities", arguments: { query: q, limit: 10 } }, undefined, LONG);
  allText.push(JSON.stringify(v));
  writeFileSync(new URL(`${i}-search-${q.toLowerCase()}.json`, OUT), JSON.stringify(v, null, 2));
  const sc = v.structuredContent;
  console.log(`\n=== search_vulnerabilities "${q}" (${Date.now() - t0} ms) ===`);
  console.log("sources:", sc.sources.map((s) => `${s.source}=${s.status}${s.count != null ? `(${s.count})` : ""}`).join(", "));
  for (const r of sc.results.slice(0, 6)) console.log(`  ${r.id} ${r.severity}${r.cvss ? ` ${r.cvss}` : ""} pub=${r.published?.slice(0, 10)}${r.kev ? " KEV" : ""} [${r.sources.join("+")}]`);
  check(sc.results.length > 0 && sc.results.every((r) => /^(CVE-\d{4}-\d{4,}|GHSA-[\w-]+)$/.test(r.id)), `"${q}" returns real CVE/GHSA ids`);
}

const t1 = Date.now();
const r1 = await plain.callTool({ name: "score_product", arguments: { url: REAL_URL } }, undefined, LONG);
const s1 = summarize("1-aliexpress-real-url", r1);
console.log(`fetch method=${s1?.fetch?.method} took ${Date.now() - t1} ms`);
for (const a of s1?.fetch?.attempts ?? []) console.log(`  attempt ${a.method}: ${a.status} — ${a.note}`);
check(typeof s1?.score === "number", "real URL returns a numeric score");
check(/carplay/i.test(s1?.product?.title ?? ""), "real URL: product title extracted from the live page");
check(s1?.category?.id === "carplay-dongle", "real URL: CarPlay category detected from the fetched content");
check(r1.content.some((c) => c.type === "resource" && c.resource.uri.startsWith("ui://")), "plain host gets embedded MCP-UI UIResource");

const r2 = await plain.callTool({ name: "score_product", arguments: {
  url: "https://www.aliexpress.com/item/1005006016474036.html",
  title: "1080P WiFi IP Camera Wireless Home Security CCTV Baby Monitor Night Vision P2P CamHi App",
  specs: "Brand Name: NoEnName_Null\nConnectivity: WiFi, P2P\nApp: CamHi\nProtocol: ONVIF, RTSP",
  price: "US $8.47", seller: "Shenzhen Smart Security Store", sellerRating: 4.3,
} }, undefined, LONG);
const s2 = summarize("2-pasted-ip-camera", r2);
check(s2?.band === "high", "cheap P2P camera scores HIGH");
check(s2?.cves?.includes("CVE-2021-28372"), "camera result cites Kalay CVE-2021-28372");
check(s2?.positives?.some((p) => p.id === "pos-local-video"), "RTSP/ONVIF recognised as positive signal");

const r2b = await plain.callTool({ name: "score_product", arguments: {
  title: "Hikvision DS-2CD1043G0-I 4MP IP camera PoE", brand: "Hikvision", fetch: false, live: false } }, undefined, LONG);
const r2c = await plain.callTool({ name: "score_product", arguments: {
  title: "Hikvision DS-2CD1043G0-I 4MP IP camera PoE", brand: "Hikvision", fetch: false } }, undefined, LONG);
const off = r2b.structuredContent, on = summarize("7-live-crossref-hikvision", r2c);
console.log(`live off=${off.score} on=${on.score} live=${JSON.stringify(on.live?.components?.map((c) => [c.query, c.delta, c.freshHighCritical.map((x) => x.id)]))}`);
check(on.live?.status === "ok" || on.live?.status === "partial", "live cross-reference ran");
check(on.score >= off.score, "live CVEs never lower the score");
check(on.score > off.score || on.live?.delta === 0, "fresh/KEV CVEs bump the score when present");
await plain.close();

// --- Host WITH MCP Apps capability ---
const apps = await connect(true);
const r3 = await apps.callTool({ name: "score_product", arguments: {
  title: "Wireless CarPlay Adapter Android Auto AI Box Plug and Play 5GHz WiFi",
  description: "Wireless CarPlay dongle for factory wired CarPlay cars, online upgrade via hotspot web page",
  price: "US $15.99", fetch: false,
} }, undefined, LONG);
const s3 = summarize("3-apps-host-carplay", r3);
check(s3?.category?.id === "carplay-dongle", "CarPlay dongle category detected");
check(!r3.content.some((c) => c.type === "resource"), "MCP Apps host gets NO embedded resource (uses _meta.ui template)");
const tpl = await apps.readResource({ uri: "ui://gadget-security/score-card" });
const html = tpl.contents[0];
check(html.mimeType === "text/html;profile=mcp-app", "template mimeType is text/html;profile=mcp-app");
check(html.text.includes("window.McpExtApps") && html.text.includes("ontoolresult"), "template inlines ext-apps App + handles tool-result");
writeFileSync(new URL("score-card-template.html", OUT), html.text);
const legacy = r1.content.find((c) => c.type === "resource");
if (legacy) writeFileSync(new URL("legacy-card-sample.html", OUT), r2.content.find((c) => c.type === "resource").resource.text);

const r4 = await apps.callTool({ name: "score_product", arguments: { title: "Shelly Plus Plug S Matter WiFi smart plug local control", brand: "Shelly", fetch: false, live: false } }, undefined, LONG);
const s4 = summarize("4-apps-host-shelly", r4);
check(s4?.band === "low", "reputable local-first smart plug scores LOW");
const lh = await apps.callTool({ name: "list_heuristics", arguments: {} });
check(lh.structuredContent?.categories?.length >= 8, "list_heuristics returns categories");
const ss = await apps.callTool({ name: "server_status", arguments: {} });
console.log("server_status:", ss.content[0].text);
check(Object.values(ss.structuredContent).every((v) => typeof v !== "string" || v.length < 40), "server_status exposes no secret-like strings");
allText.push(JSON.stringify(ss));
await apps.close();

// No secret values may ever appear in outputs
const secrets = ["NVD_API_KEY", "GITHUB_TOKEN", "ALIEXPRESS_APP_SECRET", "ALIEXPRESS_APP_KEY"].map((k) => process.env[k]).filter((v) => v && v.length > 5);
const blob = allText.join("\n");
check(secrets.every((v) => !blob.includes(v)), `no configured secret value appears in any tool output (${secrets.length} secrets in env checked)`);
check(!/ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}/.test(blob), "no GitHub-token-shaped strings in outputs");

console.log(`\n${failures ? "SMOKE FAILED" : "SMOKE PASSED"} (${failures} failures)`);
process.exit(failures ? 1 : 0);
