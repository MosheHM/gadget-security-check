/**
 * Streamable HTTP transport (stateless) for hosted deployments: ChatGPT connectors, registries, Docker, Vercel.
 * - POST /mcp     MCP JSON-RPC (Streamable HTTP, JSON responses, no session state)
 * - GET  /health  liveness + capability booleans (never values)
 * - GET  /openapi.json, POST /v1/<tool>  optional OpenAPI/REST wrapper over the read-only tools
 * - GET  /        short JSON description
 * Each request gets a fresh McpServer + transport, so it scales horizontally and works on serverless.
 */
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse, type Server } from "node:http";
import { timingSafeEqual, randomUUID } from "node:crypto";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { cfg, capabilities } from "./config.js";
import { createServer } from "./mcp.js";
import { log } from "./log.js";
import { VERSION, SERVER_NAME } from "./version.js";
import { callRestTool, isRestTool, openApiSpec } from "./restApi.js";

const startedAt = Date.now();

// --- per-IP fixed-window rate limit (in-memory; per instance) ---
const hits = new Map<string, { windowStart: number; n: number }>();
function rateLimited(ip: string): { limited: boolean; retryAfter: number } {
  const now = Date.now();
  const w = hits.get(ip);
  if (!w || now - w.windowStart >= 60_000) {
    hits.set(ip, { windowStart: now, n: 1 });
    if (hits.size > 10_000) for (const [k, v] of hits) if (now - v.windowStart >= 60_000) hits.delete(k);
    return { limited: false, retryAfter: 0 };
  }
  w.n++;
  return { limited: w.n > cfg.rateLimitPerMin, retryAfter: Math.ceil((60_000 - (now - w.windowStart)) / 1000) };
}

function clientIp(req: IncomingMessage): string {
  // Forwarding headers are only trusted behind a known proxy (TRUST_PROXY=true, or Vercel which always sets them).
  if (cfg.trustProxy) {
    const real = req.headers["x-real-ip"];
    const xff = req.headers["x-vercel-forwarded-for"] ?? req.headers["x-forwarded-for"];
    const first = (Array.isArray(real) ? real[0] : real) || (Array.isArray(xff) ? xff[0] : xff)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress || "unknown";
}

/** DNS-rebinding protection: when ALLOWED_HOSTS is set, reject requests whose Host header is not listed. */
function hostAllowed(req: IncomingMessage): boolean {
  if (!cfg.allowedHosts.length) return true;
  const host = String(req.headers.host ?? "").toLowerCase();
  const bare = host.replace(/:\d+$/, "");
  return cfg.allowedHosts.includes(host) || cfg.allowedHosts.includes(bare);
}

/** Only accept JSON bodies on the MCP endpoint. */
function contentTypeOk(req: IncomingMessage): boolean {
  const ct = String(req.headers["content-type"] ?? "").split(";")[0].trim().toLowerCase();
  return ct === "application/json";
}

function setCors(res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", cfg.corsOrigin);
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID");
  res.setHeader("Access-Control-Expose-Headers", "Mcp-Session-Id, Mcp-Protocol-Version");
  res.setHeader("Access-Control-Max-Age", "86400");
}

function json(res: ServerResponse, status: number, body: unknown, extra: Record<string, string> = {}) {
  if (res.headersSent) return;
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...extra });
  res.end(JSON.stringify(body));
}

function rpcError(res: ServerResponse, status: number, code: number, message: string, extra: Record<string, string> = {}) {
  json(res, status, { jsonrpc: "2.0", error: { code, message }, id: null }, extra);
}

function authorized(req: IncomingMessage): boolean {
  if (!cfg.mcpBearerToken) return true;
  const h = req.headers.authorization ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) return false;
  const a = Buffer.from(m[1].trim());
  const b = Buffer.from(cfg.mcpBearerToken);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function readBody(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  // Some platforms (e.g. Vercel helpers) may have parsed the body already.
  // Check readableEnded first: on Vercel, reading `req.body` triggers its lazy parser.
  if ((req as any).readableEnded) {
    const b = req.body;
    if (b === undefined || b === null || b === "") return undefined;
    if (Buffer.isBuffer(b)) return JSON.parse(b.toString("utf8"));
    return typeof b === "string" ? JSON.parse(b) : b;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    const buf = typeof c === "string" ? Buffer.from(c) : (c as Buffer);
    size += buf.length;
    if (size > cfg.maxBodyBytes) throw Object.assign(new Error("body too large"), { status: 413 });
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error("invalid JSON"), { status: 400 });
  }
}

export function healthPayload() {
  return { status: "ok", name: SERVER_NAME, version: VERSION, transport: "streamable-http", uptimeSec: Math.round((Date.now() - startedAt) / 1000), capabilities: capabilities() };
}

/** Static server card (SEP-1649) for registries/scanners: built from the real tools/list. */
let cardCache: unknown;
export async function serverCard(): Promise<unknown> {
  if (cardCache) return cardCache;
  const server = createServer({ transport: "http" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: "server-card", version: VERSION });
  await client.connect(b);
  const [tools, resources] = await Promise.all([client.listTools(), client.listResources()]);
  await client.close();
  await server.close();
  cardCache = {
    serverInfo: { name: SERVER_NAME, title: "Gadget Security Check", version: VERSION },
    authentication: { required: !!cfg.mcpBearerToken, schemes: cfg.mcpBearerToken ? ["bearer"] : [] },
    tools: tools.tools,
    resources: resources.resources,
    prompts: [],
  };
  return cardCache;
}

/**
 * OpenAI / ChatGPT plugin directory domain verification.
 * Serves the verification token from OPENAI_APPS_CHALLENGE as text/plain.
 * 404 while unset, so an empty token is never published by accident.
 */
export function openAiAppsChallenge(res: ServerResponse, method: string): void {
  const token = (process.env.OPENAI_APPS_CHALLENGE ?? "").trim();
  res.setHeader("Cache-Control", "no-store");
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" }).end("Method not allowed\n");
    return;
  }
  if (!token) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("OPENAI_APPS_CHALLENGE is not configured\n");
    return;
  }
  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" }).end(method === "HEAD" ? undefined : token);
}

/** REST/OpenAPI wrapper: same guards as /mcp (host, rate limit, auth, JSON only, body size, timeout). */
async function handleRest(req: IncomingMessage & { body?: unknown }, res: ServerResponse, method: string, tool: string): Promise<void> {
  if (!isRestTool(tool)) return json(res, 404, { error: "unknown tool", tools: ["score_product", "search_vulnerabilities", "list_heuristics"] });
  if (method !== "POST") return json(res, 405, { error: "use POST with a JSON body" }, { Allow: "POST, OPTIONS" });
  if (!hostAllowed(req)) return json(res, 403, { error: "Host header not allowed" });
  const rl = rateLimited(clientIp(req));
  if (rl.limited) return json(res, 429, { error: "Rate limit exceeded" }, { "Retry-After": String(rl.retryAfter) });
  if (!authorized(req)) return json(res, 401, { error: "Unauthorized" }, { "WWW-Authenticate": "Bearer" });
  if (!contentTypeOk(req)) return json(res, 415, { error: "Content-Type must be application/json" });
  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > cfg.maxBodyBytes) return json(res, 413, { error: "Request body too large" }, { Connection: "close" });
  let body: unknown;
  try {
    body = await readBody(req);
  } catch (e: any) {
    return json(res, e?.status ?? 400, { error: e?.status === 413 ? "Request body too large" : "Invalid JSON" });
  }
  try {
    const r = await Promise.race([
      callRestTool(tool, body),
      new Promise<never>((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { status: 504 })), cfg.requestTimeoutMs).unref?.()),
    ]);
    return json(res, r.status, r.body);
  } catch (e: any) {
    if (e?.status === 504) return json(res, 504, { error: "Request timed out" });
    // Schema validation errors from the MCP layer are the caller's fault.
    const msg = String(e?.message ?? e);
    if (/invalid|required|expected|validation/i.test(msg)) return json(res, 400, { error: msg.slice(0, 500) });
    log("error", "rest request failed", { tool, err: msg });
    return json(res, 500, { error: "Internal server error" });
  }
}

/** Node (req, res) handler, usable from node:http, Express, or a Vercel Node function. */
export async function handleHttp(req: IncomingMessage & { body?: unknown }, res: ServerResponse): Promise<void> {
  const reqId = randomUUID().slice(0, 8);
  const t0 = Date.now();
  const path = (req.url ?? "/").split("?")[0].replace(/\/+$/, "") || "/";
  const method = (req.method ?? "GET").toUpperCase();
  setCors(res);
  res.on("finish", () => log("info", "http", { reqId, method, path, status: res.statusCode, ms: Date.now() - t0 }));

  if (method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }
  if (path === "/health" || path === "/api/health" || path === "/healthz") return json(res, 200, healthPayload());
  if (path === "/.well-known/mcp/server-card.json" && method === "GET") return json(res, 200, await serverCard());
  if (path === "/.well-known/openai-apps-challenge") return openAiAppsChallenge(res, method);
  if (path === "/" && method === "GET") {
    return json(res, 200, { name: SERVER_NAME, version: VERSION, mcp: "/mcp", health: "/health", docs: "https://github.com/MosheHM/gadget-security-check" });
  }
  if (path === "/openapi.json" && method === "GET") {
    const proto = String(req.headers["x-forwarded-proto"] ?? "https").split(",")[0].trim();
    const host = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "");
    const base = host ? `${/^[a-z]+$/.test(proto) ? proto : "https"}://${host.replace(/[^A-Za-z0-9.:-]/g, "")}` : "https://gadget-security-check.vercel.app";
    return json(res, 200, await openApiSpec(base));
  }
  const rest = /^\/v1\/([a-z_]+)$/.exec(path);
  if (rest) return handleRest(req, res, method, rest[1]);
  if (path !== "/mcp" && path !== "/api/mcp") return json(res, 404, { error: "not found" });

  if (!hostAllowed(req)) return rpcError(res, 403, -32000, "Forbidden: Host header not allowed");

  const rl = rateLimited(clientIp(req));
  if (rl.limited) return rpcError(res, 429, -32000, "Rate limit exceeded", { "Retry-After": String(rl.retryAfter) });
  if (!authorized(req)) return rpcError(res, 401, -32001, "Unauthorized", { "WWW-Authenticate": "Bearer" });
  if (method === "POST" && !contentTypeOk(req)) return rpcError(res, 415, -32000, "Unsupported Media Type: Content-Type must be application/json");
  if (method !== "POST") {
    // Stateless server: no standalone SSE stream (GET) and no sessions to delete (DELETE).
    return rpcError(res, 405, -32000, "Method not allowed (stateless server: use POST)", { Allow: "POST, OPTIONS" });
  }

  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > cfg.maxBodyBytes) {
    res.setHeader("Connection", "close");
    return rpcError(res, 413, -32700, "Request body too large");
  }
  let body: unknown;
  try {
    body = await readBody(req);
  } catch (e: any) {
    if (e?.status === 413) res.setHeader("Connection", "close");
    return rpcError(res, e?.status ?? 400, -32700, e?.status === 413 ? "Request body too large" : "Parse error");
  }

  const server = createServer({ transport: "http" });
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  const timer = setTimeout(() => {
    log("warn", "request timeout", { reqId, ms: cfg.requestTimeoutMs });
    rpcError(res, 504, -32603, "Request timed out");
    void transport.close();
  }, cfg.requestTimeoutMs);
  timer.unref?.();
  res.on("close", () => {
    clearTimeout(timer);
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (e: any) {
    log("error", "mcp request failed", { reqId, err: String(e?.message ?? e) });
    rpcError(res, 500, -32603, "Internal server error");
  }
}

/** Start a standalone HTTP server (Docker / Render / Fly / local). */
export function startHttp(): Server {
  const srv = createHttpServer((req, res) => void handleHttp(req, res));
  srv.requestTimeout = cfg.requestTimeoutMs + 5_000;
  srv.headersTimeout = 30_000;
  srv.keepAliveTimeout = 10_000;
  srv.maxHeadersCount = 100;
  srv.listen(cfg.httpPort, cfg.httpHost, () => {
    log("info", "listening", { name: SERVER_NAME, version: VERSION, host: cfg.httpHost, port: cfg.httpPort, ...capabilities() });
  });
  return srv;
}
