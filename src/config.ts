/**
 * Server-side configuration. Secrets come ONLY from environment variables or the
 * server-side .env file (project root, chmod 600). Values are never logged or
 * returned — only booleans saying whether a key is configured.
 */
import { config as loadDotenv } from "dotenv";
import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ENV_PATH = process.env.ASM_ENV_FILE ?? resolve(ROOT, ".env");

if (existsSync(ENV_PATH)) {
  loadDotenv({ path: ENV_PATH, quiet: true, override: false });
  try {
    const mode = statSync(ENV_PATH).mode & 0o777;
    if (mode & 0o077) console.error(`[config] WARNING: ${ENV_PATH} is readable by group/others (mode ${mode.toString(8)}). Run: chmod 600 .env`);
  } catch {
    /* ignore */
  }
}

const str = (k: string) => {
  const v = process.env[k]?.trim();
  return v ? v : undefined;
};
const num = (k: string, d: number) => {
  const v = Number(process.env[k]);
  return Number.isFinite(v) && v > 0 ? v : d;
};

/** Hosted/HTTP mode: `--http`, MCP_TRANSPORT=http, or running on Vercel. Changes some safe defaults. */
export const IS_HTTP = process.argv.includes("--http") || (process.env.MCP_TRANSPORT ?? "").toLowerCase() === "http" || !!process.env.VERCEL;

export const cfg = {
  transport: (IS_HTTP ? "http" : "stdio") as "stdio" | "http",
  httpHost: str("HOST") ?? "0.0.0.0",
  httpPort: num("PORT", 8080),
  /** Optional static bearer token for the HTTP endpoint (secret). Unset = public, read-only tools. */
  mcpBearerToken: str("MCP_BEARER_TOKEN"),
  rateLimitPerMin: num("RATE_LIMIT_PER_MIN", 60),
  maxBodyBytes: num("MAX_BODY_BYTES", 1_000_000),
  requestTimeoutMs: num("REQUEST_TIMEOUT_MS", 120_000),
  corsOrigin: str("CORS_ORIGIN") ?? "*",
  trustProxy: /^(1|true|yes)$/i.test(str("TRUST_PROXY") ?? "") || !!process.env.VERCEL,
  allowedHosts: (str("ALLOWED_HOSTS") ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean),
  logLevel: (str("LOG_LEVEL") ?? "info") as "debug" | "info" | "warn" | "error",
  nvdApiKey: str("NVD_API_KEY"),
  githubToken: str("GITHUB_TOKEN"),
  aliAppKey: str("ALIEXPRESS_APP_KEY"),
  aliAppSecret: str("ALIEXPRESS_APP_SECRET"),
  aliTrackingId: str("ALIEXPRESS_TRACKING_ID"),
  aliTargetCurrency: str("ALIEXPRESS_TARGET_CURRENCY") ?? "USD",
  aliTargetLanguage: str("ALIEXPRESS_TARGET_LANGUAGE") ?? "EN",
  aliShipTo: str("ALIEXPRESS_SHIP_TO") ?? "IL",
  // The full-browser path is for local/stdio use. Hosted HTTP deployments default to API + plain fetch.
  headless: (str("HEADLESS") ?? (IS_HTTP ? "off" : "auto")) as "auto" | "on" | "off",
  chromePath: str("CHROME_PATH"),
  headlessRetries: num("HEADLESS_RETRIES", 2),
  headlessTimeoutMs: num("HEADLESS_TIMEOUT_MS", 60000),
  fetchTimeoutMs: num("FETCH_TIMEOUT_MS", 12000),
  liveCve: (str("LIVE_CVE") ?? "on") as "on" | "off",
  cacheDir: str("CACHE_DIR") ?? (process.env.VERCEL ? "/tmp/aliexpress-sec-cache" : resolve(ROOT, "cache-data")),
  cacheTtlHours: num("CACHE_TTL_HOURS", 6),
  // Stateless HTTP can't see the client's capabilities on tools/call, so don't embed the legacy card by default.
  legacyUi: (str("LEGACY_UI") ?? (IS_HTTP ? "never" : "auto")) as "auto" | "always" | "never",
  /** App origin declared on the MCP Apps UI resource (_meta.ui.domain). Override for self-hosted deployments. */
  uiDomain: str("UI_DOMAIN") ?? "https://aliexpress-security-mcp.vercel.app",
};

/** Which optional capabilities are configured (booleans only — never values). */
export function capabilities() {
  return {
    nvdApiKey: !!cfg.nvdApiKey,
    githubToken: !!cfg.githubToken,
    aliexpressApi: !!(cfg.aliAppKey && cfg.aliAppSecret),
    headless: cfg.headless,
    liveCve: cfg.liveCve,
    httpAuth: !!cfg.mcpBearerToken,
  };
}

/** Remove any configured secret value from a string before it leaves the server. */
export function redact(s: string): string {
  let out = String(s);
  for (const v of [cfg.nvdApiKey, cfg.githubToken, cfg.aliAppKey, cfg.aliAppSecret, cfg.aliTrackingId, cfg.mcpBearerToken]) {
    if (v && v.length >= 4) out = out.split(v).join("[REDACTED]");
  }
  return out;
}
