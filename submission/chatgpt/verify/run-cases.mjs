// Runs the 5 positive review cases' tool calls against an MCP endpoint and saves structuredContent.
// Usage: node run-cases.mjs <endpoint> <outdir>
import { writeFileSync, mkdirSync } from "node:fs";
const [endpoint = "https://aliexpress-security-mcp.vercel.app/mcp", out = "out"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const cases = {
  "1-carplay": ["score_product", { title: "Wireless CarPlay Android Auto adapter, plug and play, 5.8GHz WiFi + Bluetooth, online firmware upgrade via app" }],
  "2-camera": ["score_product", { title: "Mini WiFi IP camera 1080P, P2P remote view, works with CamHi / iLnkP2P app, default password, two-way audio" }],
  "3-shelly-url": ["score_product", { url: "https://www.shelly.com/products/shelly-plug-s-gen3" }],
  "4-hikvision": ["search_vulnerabilities", { query: "Hikvision", sort: "severity", limit: 20 }],
  "5-heuristics": ["list_heuristics", {}],
};
let id = 0;
for (const [name, [tool, args]] of Object.entries(cases)) {
  const t0 = Date.now();
  const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method: "tools/call", params: { name: tool, arguments: args } }) });
  const txt = await r.text();
  let json;
  try { json = JSON.parse(txt.startsWith("{") ? txt : txt.split("\n").find((l) => l.startsWith("data:")).slice(5)); }
  catch { console.log(name, "HTTP", r.status, txt.slice(0, 200)); continue; }
  const sc = json.result?.structuredContent ?? json;
  writeFileSync(`${out}/${name}.json`, JSON.stringify(sc, null, 2));
  const kev = (sc.cves ?? sc.results ?? []).filter((c) => c.kev).map((c) => c.id);
  console.log(name.padEnd(13), `${Date.now() - t0}ms`, "score", sc.score, sc.band ?? "", sc.confidence ?? "", "|", sc.category?.label ?? "", "| title", (sc.product?.title ?? "").slice(0, 40), "| issues", (sc.issues ?? []).map((i) => i.id ?? i.title).join(",").slice(0, 120), "| KEV", kev.join(","), "| n", (sc.results ?? []).length || "", json.result?.isError ? "ERROR" : "");
}
