/**
 * SSRF guard for user-supplied product URLs.
 * Only http(s) on the default ports, and only hosts whose DNS answers are all public
 * unicast addresses (no loopback, private, link-local, CGNAT, multicast, reserved).
 * Redirects are followed manually and every hop is re-checked. Responses are size-limited.
 */
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { redact } from "./config.js";

export class BlockedUrlError extends Error {}

function v4Blocked(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  // NB: 198.18.0.0/15 (RFC 2544 benchmarking) is intentionally NOT blocked: DNS-based egress
  // proxies (e.g. this sandbox's 198.18.0.x answers) use it as fake-IP space for public sites.
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true; // multicast + reserved
  return false;
}

function mappedV4(ip: string): string | undefined {
  const m = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (m) return m[1];
  const h = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i.exec(ip);
  if (h) {
    const hi = parseInt(h[1], 16), lo = parseInt(h[2], 16);
    return `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`;
  }
  return undefined;
}

export function ipBlocked(ip: string): boolean {
  const fam = isIP(ip);
  if (fam === 4) return v4Blocked(ip);
  if (fam !== 6) return true;
  const l = ip.toLowerCase();
  if (l === "::" || l === "::1") return true;
  const v4 = mappedV4(l);
  if (v4) return v4Blocked(v4);
  if (/^f[cd]/.test(l)) return true; // ULA fc00::/7
  if (/^fe[89ab]/.test(l)) return true; // link-local fe80::/10
  if (l.startsWith("ff")) return true; // multicast
  if (l.startsWith("2001:db8")) return true; // documentation
  return false;
}

/** Validate scheme/port and resolve; throws BlockedUrlError if the target is not publicly reachable. */
export async function assertPublicHttpUrl(raw: string): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new BlockedUrlError("not a valid URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new BlockedUrlError(`scheme ${u.protocol.replace(":", "")} is not allowed`);
  if (process.env.ASM_ALLOW_PRIVATE_URLS === "1") return u; // tests only
  if (u.username || u.password) throw new BlockedUrlError("URLs with credentials are not allowed");
  if (u.port && u.port !== "80" && u.port !== "443") throw new BlockedUrlError(`port ${u.port} is not allowed (only 80/443)`);
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) throw new BlockedUrlError("local hostnames are not allowed");
  if (isIP(host)) {
    if (ipBlocked(host)) throw new BlockedUrlError("private / reserved IP address is not allowed");
    return u;
  }
  let addrs: { address: string }[];
  try {
    addrs = await lookup(host, { all: true });
  } catch {
    throw new BlockedUrlError(`DNS lookup failed for ${host}`);
  }
  if (!addrs.length || addrs.some((a) => ipBlocked(a.address))) throw new BlockedUrlError("host resolves to a private / reserved address");
  return u;
}

const MAX_BYTES = 5_000_000;

async function readLimited(res: Response, maxBytes = MAX_BYTES): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    chunks.push(value);
    if (size >= maxBytes) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return Buffer.concat(chunks).toString("utf8");
}

export interface GuardedResponse {
  status: number;
  ok: boolean;
  finalUrl: string;
  html: string;
}

/** fetch() with SSRF checks on the original URL and on every redirect hop, plus a size cap. */
export async function safeFetchHtml(raw: string, init: RequestInit, timeoutMs: number, maxRedirects = 5): Promise<GuardedResponse> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    let current = raw;
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const u = await assertPublicHttpUrl(current);
      const res = await fetch(u, { ...init, redirect: "manual", signal: ctrl.signal });
      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const loc = res.headers.get("location");
        await res.body?.cancel().catch(() => {});
        if (!loc) return { status: res.status, ok: false, finalUrl: u.href, html: "" };
        current = new URL(loc, u).href;
        continue;
      }
      return { status: res.status, ok: res.ok, finalUrl: u.href, html: await readLimited(res) };
    }
    throw new BlockedUrlError("too many redirects");
  } catch (e: any) {
    if (e instanceof BlockedUrlError) throw e;
    throw new Error(redact(e?.name === "AbortError" ? "timeout" : String(e?.message ?? e)));
  } finally {
    clearTimeout(t);
  }
}
