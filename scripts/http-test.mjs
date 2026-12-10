// HTTP transport test: starts `node dist/server.js --http` and talks MCP Streamable HTTP to it.
import { spawn } from "node:child_process";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

let failures = 0;
const hdrs = { "content-type": "application/json", accept: "application/json, text/event-stream" };
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) failures++; };
const children = [];
process.on("exit", () => children.forEach((c) => c.kill("SIGKILL")));
setTimeout(() => { console.log("HTTP TEST FAILED (global timeout)"); process.exit(1); }, 180_000).unref();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function start(port, env = {}) {
  const p = spawn(process.execPath, ["dist/server.js", "--http"], {
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", LOG_LEVEL: "warn", ASM_ENV_FILE: "/nonexistent", ...env },
    stdio: ["ignore", "inherit", "pipe"],
  });
  children.push(p);
  let err = "";
  p.stderr.on("data", (d) => (err += d));
  p.logs = () => err;
  return p;
}
async function waitHealth(base) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`${base}/health`); if (r.ok) return r.json(); } catch {}
    await sleep(100);
  }
  throw new Error("server did not come up");
}

// --- 1. public server ---
const PORT = 18000 + Math.floor(Math.random() * 1000);
const base = `http://127.0.0.1:${PORT}`;
const srv = start(PORT, { RATE_LIMIT_PER_MIN: "60", ALLOWED_HOSTS: "127.0.0.1,localhost" });
const h = await waitHealth(base);
check(h.status === "ok" && h.transport === "streamable-http", "/health returns ok");
check(h.capabilities.headless === "off", "hosted HTTP mode defaults HEADLESS=off");
check(Object.values(h.capabilities).every((v) => typeof v === "boolean" || ["on", "off", "auto"].includes(v)), "/health exposes only booleans/modes");

const client = new Client({ name: "http-test", version: "1.0.0" }, { capabilities: { extensions: { "io.modelcontextprotocol/ui": { mimeTypes: ["text/html;profile=mcp-app"] } } } });
await client.connect(new StreamableHTTPClientTransport(new URL(`${base}/mcp`)));
check(client.getServerVersion()?.name === "gadget-security-check", "initialize over Streamable HTTP");
const tools = (await client.listTools()).tools.map((t) => t.name).sort();
console.log("tools:", tools.join(", "));
check(["fetch", "list_heuristics", "score_product", "search", "search_vulnerabilities", "server_status"].every((t) => tools.includes(t)), "all tools listed (incl. search/fetch)");
const sp = (await client.listTools()).tools.find((t) => t.name === "score_product");
check(sp?._meta?.ui?.resourceUri === "ui://gadget-security/score-card", "score_product carries MCP Apps _meta.ui.resourceUri");
const tpl = await client.readResource({ uri: "ui://gadget-security/score-card" });
check(tpl.contents[0].mimeType === "text/html;profile=mcp-app" && tpl.contents[0].text.includes("McpExtApps"), "UI template served over HTTP");
const lan = await client.callTool({ name: "score_product", arguments: { url: "http://192.168.1.1/" } });
check(lan.isError === true && /only reads public product pages/.test(lan.content[0].text), "score_product refuses a private-network URL with a clear error (no score)");
const uiMeta = tpl.contents[0]._meta?.ui ?? {};
check(/^https:\/\//.test(uiMeta.domain ?? "") && Array.isArray(uiMeta.csp?.connectDomains) && uiMeta.csp.connectDomains.length === 0 && Array.isArray(uiMeta.csp?.resourceDomains), "UI resource declares _meta.ui.domain and an empty CSP allowlist");
const toolsAnn = (await client.listTools()).tools;
check(toolsAnn.every((t) => t.title && typeof t.annotations?.readOnlyHint === "boolean" && typeof t.annotations?.destructiveHint === "boolean" && typeof t.annotations?.openWorldHint === "boolean"), "every tool has a title and explicit readOnly/destructive/openWorld hints");

const r = await client.callTool({ name: "score_product", arguments: { title: "1080P WiFi IP Camera P2P CamHi App baby monitor", price: "US $8.50", fetch: false, live: false } });
check(typeof r.structuredContent?.score === "number" && r.structuredContent.band === "high", `score_product over HTTP (score ${r.structuredContent?.score})`);
check(!r.content.some((c) => c.type === "resource"), "HTTP mode: no embedded legacy card by default (LEGACY_UI=never)");

const s = await client.callTool({ name: "search", arguments: { query: "iLnkP2P" } });
const sr = JSON.parse(s.content[0].text).results;
check(sr.length > 0 && sr.every((x) => x.id && x.title && x.url), `search returns {results:[{id,title,url}]} (${sr.map((x) => x.id).join(", ")})`);
if (sr[0]) {
  const f = await client.callTool({ name: "fetch", arguments: { id: sr[0].id } });
  const doc = JSON.parse(f.content[0].text);
  check(doc.id === sr[0].id && doc.text && doc.url, `fetch(${sr[0].id}) returns {id,title,text,url,metadata}`);
}
await client.close();

const card = await (await fetch(`${base}/.well-known/mcp/server-card.json`)).json();
check(card.serverInfo?.name === "gadget-security-check" && card.tools?.length >= 6, "/.well-known/mcp/server-card.json lists the tools");
// --- OpenAPI / REST wrapper ---
const oa = await (await fetch(`${base}/openapi.json`)).json();
check(oa.openapi?.startsWith("3.0") && ["/v1/score_product", "/v1/search_vulnerabilities", "/v1/list_heuristics"].every((p) => oa.paths?.[p]?.post?.operationId) && oa.servers?.[0]?.url, "GET /openapi.json describes the REST tools (OpenAPI 3.0)");
const restOk = await fetch(`${base}/v1/score_product`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Mini WiFi IP camera P2P default password", live: false }) });
const restOkJson = await restOk.json();
check(restOk.status === 200 && typeof restOkJson.score === "number" && restOkJson.band, `POST /v1/score_product returns the structured result (score ${restOkJson.score})`);
const restLan = await fetch(`${base}/v1/score_product`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: "http://192.168.1.1/" }) });
const restLanJson = await restLan.json();
check(restLan.status === 400 && /only reads public product pages/.test(restLanJson.error ?? ""), "POST /v1/score_product refuses a private-network URL (400)");
const restBad = await fetch(`${base}/v1/search_vulnerabilities`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: "x" }) });
check(restBad.status === 400, "POST /v1/search_vulnerabilities rejects invalid input (400)");
check((await fetch(`${base}/v1/score_product`)).status === 405 && (await fetch(`${base}/v1/nope`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status === 404, "REST: GET is 405, unknown tool is 404");
check((await fetch(`${base}/v1/list_heuristics`, { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" })).status === 415, "REST: non-JSON content type is 415");
const restH = await (await fetch(`${base}/v1/list_heuristics`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).json();
check(Array.isArray(restH.categories) && restH.categories.length > 5, "POST /v1/list_heuristics returns categories");

const ct = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
check(ct.status === 415, "non-JSON Content-Type → 415");
const { request } = await import("node:http");
const postWithHost = (host) => new Promise((resolve, reject) => {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });
  const r = request({ host: "127.0.0.1", port: PORT, path: "/mcp", method: "POST", headers: { ...hdrs, host, "content-length": Buffer.byteLength(body) } }, (res) => { res.resume(); res.on("end", () => resolve(res.statusCode)); });
  r.on("error", reject);
  r.end(body);
});
const okHost = { status: await postWithHost("127.0.0.1:" + PORT) };
const badHost = { status: await postWithHost("evil.example") };
check(okHost.status === 200 && badHost.status === 403, `ALLOWED_HOSTS: listed host 200, foreign Host 403 (${okHost.status}/${badHost.status})`);
const g = await fetch(`${base}/mcp`);
check(g.status === 405, "GET /mcp → 405 (stateless)");
let bigStatus;
try {
  bigStatus = (await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "x".repeat(1_100_000) })).status;
} catch (e) {
  bigStatus = /ECONNRESET|EPIPE/.test(String(e?.cause ?? e)) ? "reset" : String(e);
}
check(bigStatus === 413 || bigStatus === "reset", `oversized body rejected (${bigStatus})`);
const bad = await fetch(`${base}/mcp`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: "{not json" });
check(bad.status === 400, "invalid JSON → 400");
const opt = await fetch(`${base}/mcp`, { method: "OPTIONS" });
check(opt.status === 204 && opt.headers.get("access-control-allow-origin") === "*", "CORS preflight");
let limited = false;
for (let i = 0; i < 70 && !limited; i++) limited = (await fetch(`${base}/mcp`)).status === 429;
check(limited, "rate limit → 429");

srv.kill("SIGTERM");
const code = await new Promise((res) => srv.on("exit", (c) => res(c)));
check(code === 0, "graceful shutdown on SIGTERM (exit 0)");

// --- 2. bearer-protected server ---
const P2 = PORT + 1;
const TOKEN = "test-token-" + Math.random().toString(36).slice(2);
const srv2 = start(P2, { MCP_BEARER_TOKEN: TOKEN });
await waitHealth(`http://127.0.0.1:${P2}`);
const init = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } };
const hdr = hdrs;
const noAuth = await fetch(`http://127.0.0.1:${P2}/mcp`, { method: "POST", headers: hdr, body: JSON.stringify(init) });
check(noAuth.status === 401, "MCP_BEARER_TOKEN set: missing token → 401");
const withAuth = await fetch(`http://127.0.0.1:${P2}/mcp`, { method: "POST", headers: { ...hdr, authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(init) });
const wj = await withAuth.json();
check(withAuth.status === 200 && wj.result?.serverInfo?.name === "gadget-security-check", "valid bearer token → initialize OK");
const health2 = await (await fetch(`http://127.0.0.1:${P2}/health`)).text();
srv2.kill("SIGTERM");
await new Promise((res) => srv2.on("exit", res));
check(!health2.includes(TOKEN) && !srv2.logs().includes(TOKEN), "bearer token never appears in /health or logs");

// --- 3. OpenAI plugin directory domain verification ---
const P3 = PORT + 2;
const srv3 = start(P3, { OPENAI_APPS_CHALLENGE: "" });
await waitHealth(`http://127.0.0.1:${P3}`);
const ch0 = await fetch(`http://127.0.0.1:${P3}/.well-known/openai-apps-challenge`);
check(ch0.status === 404, "openai-apps-challenge unset → 404 (no empty token)");
srv3.kill("SIGTERM");
await new Promise((res) => srv3.on("exit", res));

const P4 = PORT + 3;
const CHALLENGE = "verify-" + Math.random().toString(36).slice(2);
const srv4 = start(P4, { OPENAI_APPS_CHALLENGE: CHALLENGE });
await waitHealth(`http://127.0.0.1:${P4}`);
const ch1 = await fetch(`http://127.0.0.1:${P4}/.well-known/openai-apps-challenge`);
const chText = await ch1.text();
check(ch1.status === 200 && chText === CHALLENGE && /^text\/plain/.test(ch1.headers.get("content-type") ?? ""), "openai-apps-challenge set → 200 text/plain exact token");
const chPost = await fetch(`http://127.0.0.1:${P4}/.well-known/openai-apps-challenge`, { method: "POST" });
check(chPost.status === 405, "openai-apps-challenge POST → 405");
srv4.kill("SIGTERM");
await new Promise((res) => srv4.on("exit", res));

console.log(`\n${failures ? "HTTP TEST FAILED" : "HTTP TEST PASSED"} (${failures} failures)`);
process.exit(failures ? 1 : 0);
