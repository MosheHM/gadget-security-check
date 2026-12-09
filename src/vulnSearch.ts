/**
 * Live vulnerability search across public sources:
 *   - NVD CVE API 2.0           (optional NVD_API_KEY → higher rate limit)
 *   - CIRCL Vulnerability-Lookup (cve.circl.lu, full-text search)
 *   - GitHub Security Advisories (GraphQL with GITHUB_TOKEN, REST without)
 *   - CISA KEV catalog           (known-exploited enrichment + matching entries)
 * Every source degrades independently (down / rate-limited → status reported, others still used).
 */
import { cfg, redact } from "./config.js";
import { cached, cacheGet, cacheSet } from "./cache.js";

export type Sev = "critical" | "high" | "medium" | "low" | "none" | "unknown";
export interface VulnRecord {
  id: string; // CVE id when known, else GHSA/other id
  aliases: string[];
  severity: Sev;
  cvss?: number;
  cvssVersion?: string;
  published?: string;
  modified?: string;
  summary: string;
  url: string;
  sources: string[];
  kev?: { dateAdded: string; ransomware?: string; requiredAction?: string };
  references?: string[];
}
export interface SourceStatus {
  source: string;
  status: "ok" | "empty" | "rate_limited" | "error" | "skipped" | "cached";
  count: number;
  note?: string;
}
export interface VulnSearchResult {
  query: string;
  results: VulnRecord[];
  sources: SourceStatus[];
  totalBeforeLimit: number;
  generatedAt: string;
  notes: string[];
}
export interface VulnSearchOpts {
  limit?: number;
  sinceDays?: number;
  sources?: ("nvd" | "circl" | "github" | "kev")[];
  sort?: "recent" | "severity";
  minSeverity?: Sev;
  timeoutMs?: number;
}

const UA = "gadget-security-check/0.2 (+security research tool)";
const SEV_RANK: Record<Sev, number> = { critical: 4, high: 3, medium: 2, low: 1, none: 0, unknown: 0 };
const sevFromScore = (s?: number): Sev => (s === undefined ? "unknown" : s >= 9 ? "critical" : s >= 7 ? "high" : s >= 4 ? "medium" : s > 0 ? "low" : "none");
const normSev = (s?: string): Sev => {
  const v = (s ?? "").toLowerCase();
  if (v === "moderate") return "medium";
  return (["critical", "high", "medium", "low", "none"].includes(v) ? v : "unknown") as Sev;
};

class HttpError extends Error {
  constructor(public status: number, msg: string) {
    super(msg);
  }
}

async function getJson(url: string, init: RequestInit = {}, timeoutMs = 20000): Promise<any> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal, headers: { "User-Agent": UA, Accept: "application/json", ...(init.headers ?? {}) } });
    if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status}`);
    return await res.json();
  } catch (e: any) {
    if (e?.name === "AbortError") throw new HttpError(0, "timeout");
    throw e;
  } finally {
    clearTimeout(t);
  }
}

function errStatus(e: any, source: string): SourceStatus {
  const code = e instanceof HttpError ? e.status : 0;
  const rl = code === 429 || code === 403 || (code === 503 && source === "nvd");
  return { source, status: rl ? "rate_limited" : "error", count: 0, note: redact(e?.message ?? String(e)) };
}

/* ---------------- NVD ---------------- */
let nvdNext = 0;
async function nvdThrottle() {
  // Public limit: 5 req / 30 s without key, 50 / 30 s with key.
  const gap = cfg.nvdApiKey ? 700 : 6500;
  const now = Date.now();
  const wait = Math.max(0, nvdNext - now);
  nvdNext = Math.max(now, nvdNext) + gap;
  if (wait) await new Promise((r) => setTimeout(r, wait));
}

function parseNvd(item: any): VulnRecord {
  const c = item.cve;
  const m = c.metrics ?? {};
  const pick = (arr: any[] | undefined) => arr?.find((x) => x.type === "Primary") ?? arr?.[0];
  const v40 = pick(m.cvssMetricV40), v31 = pick(m.cvssMetricV31), v30 = pick(m.cvssMetricV30), v2 = pick(m.cvssMetricV2);
  const best = v31 ?? v40 ?? v30 ?? v2;
  const score: number | undefined = best?.cvssData?.baseScore;
  const sev = normSev(best?.cvssData?.baseSeverity ?? best?.baseSeverity) !== "unknown" ? normSev(best?.cvssData?.baseSeverity ?? best?.baseSeverity) : sevFromScore(score);
  const rec: VulnRecord = {
    id: c.id,
    aliases: [],
    severity: sev,
    cvss: score,
    cvssVersion: best?.cvssData?.version,
    published: c.published ? c.published + (c.published.endsWith("Z") ? "" : "Z") : undefined,
    modified: c.lastModified ? c.lastModified + (c.lastModified.endsWith("Z") ? "" : "Z") : undefined,
    summary: (c.descriptions?.find((d: any) => d.lang === "en")?.value ?? "").slice(0, 600),
    url: `https://nvd.nist.gov/vuln/detail/${c.id}`,
    sources: ["nvd"],
    references: (c.references ?? []).slice(0, 5).map((r: any) => r.url),
  };
  if (c.cisaExploitAdd) rec.kev = { dateAdded: c.cisaExploitAdd, requiredAction: c.cisaRequiredAction };
  return rec;
}

async function searchNvd(q: string, opts: VulnSearchOpts): Promise<[VulnRecord[], SourceStatus]> {
  const key = `nvd:${q.toLowerCase()}:${opts.sinceDays ?? 0}`;
  const hit = cacheGet<VulnRecord[]>(key);
  if (hit) return [hit, { source: "nvd", status: "cached", count: hit.length }];
  const headers: Record<string, string> = cfg.nvdApiKey ? { apiKey: cfg.nvdApiKey } : {};
  const base = "https://services.nvd.nist.gov/rest/json/cves/2.0";
  const params = new URLSearchParams({ keywordSearch: q, resultsPerPage: "100" });
  const since = opts.sinceDays;
  if (since && since <= 120) {
    const end = new Date();
    const start = new Date(end.getTime() - since * 86400000);
    params.set("pubStartDate", start.toISOString().replace("Z", ""));
    params.set("pubEndDate", end.toISOString().replace("Z", ""));
  }
  try {
    await nvdThrottle();
    let data = await getJson(`${base}?${params}`, { headers }, opts.timeoutMs);
    // NVD returns oldest first: fetch the LAST page to get the most recent CVEs.
    if (data.totalResults > data.resultsPerPage) {
      params.set("startIndex", String(Math.max(0, data.totalResults - 100)));
      await nvdThrottle();
      data = await getJson(`${base}?${params}`, { headers }, opts.timeoutMs);
    }
    const recs = (data.vulnerabilities ?? []).map(parseNvd);
    cacheSet(key, recs, cfg.cacheTtlHours * 3600000);
    return [recs, { source: "nvd", status: recs.length ? "ok" : "empty", count: recs.length, note: `${data.totalResults} total matches${cfg.nvdApiKey ? " (API key)" : " (no API key: 5 req/30s)"}` }];
  } catch (e) {
    return [[], errStatus(e, "nvd")];
  }
}

/* ---------------- CIRCL ---------------- */
function parseCircl(x: any): VulnRecord | undefined {
  if (x?.cveMetadata) {
    const cna = x.containers?.cna ?? {};
    const metricsAll = [...(cna.metrics ?? []), ...((x.containers?.adp ?? []).flatMap((a: any) => a.metrics ?? []))];
    let score: number | undefined, ver: string | undefined, sevStr: string | undefined;
    for (const m of metricsAll) {
      const v = m.cvssV3_1 ?? m.cvssV4_0 ?? m.cvssV3_0 ?? m.cvssV2_0;
      if (v?.baseScore !== undefined) {
        score = v.baseScore;
        ver = v.version;
        sevStr = v.baseSeverity;
        break;
      }
    }
    const id = x.cveMetadata.cveId;
    return {
      id,
      aliases: [],
      severity: sevStr ? normSev(sevStr) : sevFromScore(score),
      cvss: score,
      cvssVersion: ver,
      published: x.cveMetadata.datePublished,
      modified: x.cveMetadata.dateUpdated,
      summary: (cna.descriptions?.find((d: any) => d.lang?.startsWith("en"))?.value ?? cna.title ?? "").slice(0, 600),
      url: `https://vulnerability.circl.lu/vuln/${id.toLowerCase()}`,
      sources: ["circl"],
      references: (cna.references ?? []).slice(0, 5).map((r: any) => r.url),
    };
  }
  if (x?.id && (x.details || x.summary)) {
    // OSV-style (GHSA / PYSEC / etc.)
    const cve = [x.id, ...(x.aliases ?? [])].find((a: string) => /^CVE-/.test(a));
    const dbSev = x.database_specific?.severity;
    return {
      id: cve ?? x.id,
      aliases: [x.id, ...(x.aliases ?? [])].filter((a: string) => a !== (cve ?? x.id)),
      severity: normSev(dbSev),
      published: x.published,
      modified: x.modified,
      summary: (x.summary ?? x.details ?? "").slice(0, 600),
      url: `https://vulnerability.circl.lu/vuln/${String(x.id).toLowerCase()}`,
      sources: ["circl"],
    };
  }
  return undefined;
}

/**
 * True when every query word (3+ chars) appears in `text`. CIRCL full-text search stems words
 * ("Shelly" also matches "Windows Shell", "CamHi" matches unrelated "cam..." records), so raw
 * CIRCL records are checked against the query before they're used.
 */
export function mentionsAllWords(text: string, q: string): boolean {
  const words = q.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!words.length) return true;
  const hay = text.toLowerCase();
  // Match at a word start so "pro" doesn't match "product", while "shelly" still matches "www.shelly.com".
  return words.every((w) => new RegExp(`(^|[^a-z0-9])${w}`).test(hay));
}

/** All string values in a JSON value (not keys), joined, so field names can't cause matches. */
export function jsonText(x: unknown): string {
  const out: string[] = [];
  const walk = (v: unknown): void => {
    if (typeof v === "string") out.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(x);
  return out.join(" \n ");
}

async function searchCircl(q: string, opts: VulnSearchOpts): Promise<[VulnRecord[], SourceStatus]> {
  const key = `circl3:${q.toLowerCase()}`;
  const hit = cacheGet<VulnRecord[]>(key);
  if (hit) return [hit, { source: "circl", status: "cached", count: hit.length }];
  try {
    const data = await getJson(`https://cve.circl.lu/api/vulnerability/fulltext?${new URLSearchParams({ q, per_page: "100" })}`, {}, opts.timeoutMs);
    // Keep only records whose raw JSON (descriptions, affected vendor/product, references) names the query.
    const recs = (data.data ?? []).filter((x: any) => mentionsAllWords(jsonText(x), q)).map(parseCircl).filter(Boolean) as VulnRecord[];
    cacheSet(key, recs, cfg.cacheTtlHours * 3600000);
    return [recs, { source: "circl", status: recs.length ? "ok" : "empty", count: recs.length, note: `${data.metadata?.count ?? recs.length} total matches` }];
  } catch (e) {
    return [[], errStatus(e, "circl")];
  }
}

/* ---------------- GitHub Advisories ---------------- */
async function searchGithub(q: string, opts: VulnSearchOpts): Promise<[VulnRecord[], SourceStatus]> {
  const key = `gh:${q.toLowerCase()}:${cfg.githubToken ? "gql" : "rest"}`;
  const hit = cacheGet<VulnRecord[]>(key);
  if (hit) return [hit, { source: "github", status: "cached", count: hit.length }];
  try {
    let recs: VulnRecord[] = [];
    if (cfg.githubToken) {
      const query = `query($pkg:String!){ securityVulnerabilities(first:50, package:$pkg, orderBy:{field:UPDATED_AT,direction:DESC}){ nodes{ severity package{name ecosystem} advisory{ ghsaId summary severity publishedAt updatedAt permalink identifiers{type value} cvss{score} } } } }`;
      const data = await getJson("https://api.github.com/graphql", {
        method: "POST",
        headers: { Authorization: `bearer ${cfg.githubToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { pkg: q } }),
      }, opts.timeoutMs);
      if (data.errors?.length) throw new Error(data.errors.map((e: any) => e.message).join("; "));
      const seen = new Set<string>();
      for (const n of data.data?.securityVulnerabilities?.nodes ?? []) {
        const a = n.advisory;
        if (seen.has(a.ghsaId)) continue;
        seen.add(a.ghsaId);
        const cve = a.identifiers?.find((i: any) => i.type === "CVE")?.value;
        recs.push({ id: cve ?? a.ghsaId, aliases: [a.ghsaId].filter((x) => x !== (cve ?? a.ghsaId)), severity: normSev(a.severity), cvss: a.cvss?.score || undefined, published: a.publishedAt, modified: a.updatedAt, summary: `${a.summary} (package: ${n.package?.ecosystem}/${n.package?.name})`, url: a.permalink, sources: ["github"] });
      }
    } else {
      const data = await getJson(`https://api.github.com/advisories?${new URLSearchParams({ affects: q, per_page: "50", sort: "published", direction: "desc" })}`, {}, opts.timeoutMs);
      recs = (data ?? []).map((a: any) => ({
        id: a.cve_id ?? a.ghsa_id,
        aliases: a.cve_id ? [a.ghsa_id] : [],
        severity: normSev(a.severity),
        cvss: a.cvss?.score ?? a.cvss_severities?.cvss_v3?.score ?? undefined,
        published: a.published_at,
        modified: a.updated_at,
        summary: `${a.summary}${a.vulnerabilities?.[0]?.package ? ` (package: ${a.vulnerabilities[0].package.ecosystem}/${a.vulnerabilities[0].package.name})` : ""}`,
        url: a.html_url,
        sources: ["github"],
      }));
    }
    cacheSet(key, recs, cfg.cacheTtlHours * 3600000);
    return [recs, { source: "github", status: recs.length ? "ok" : "empty", count: recs.length, note: cfg.githubToken ? "GraphQL (token)" : "REST, unauthenticated (60 req/h); matches open-source package names only" }];
  } catch (e) {
    return [[], errStatus(e, "github")];
  }
}

/* ---------------- CISA KEV ---------------- */
interface KevEntry { cveID: string; vendorProject: string; product: string; vulnerabilityName: string; dateAdded: string; shortDescription: string; requiredAction: string; knownRansomwareCampaignUse: string }
async function loadKev(timeoutMs?: number): Promise<{ entries: KevEntry[]; version?: string; status: SourceStatus["status"]; note?: string }> {
  const key = "kev:catalog";
  const hit = cacheGet<{ entries: KevEntry[]; version: string }>(key);
  if (hit) return { ...hit, status: "cached" };
  try {
    const d = await getJson("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", {}, timeoutMs ?? 30000);
    const v = { entries: d.vulnerabilities as KevEntry[], version: d.catalogVersion as string };
    cacheSet(key, v, 12 * 3600000);
    return { ...v, status: "ok" };
  } catch (e: any) {
    return { entries: [], status: errStatus(e, "kev").status, note: redact(e?.message ?? String(e)) };
  }
}

/* ---------------- Orchestration ---------------- */
function merge(into: Map<string, VulnRecord>, r: VulnRecord) {
  const ex = into.get(r.id);
  if (!ex) return void into.set(r.id, { ...r, aliases: [...r.aliases], sources: [...r.sources] });
  ex.sources = [...new Set([...ex.sources, ...r.sources])];
  ex.aliases = [...new Set([...ex.aliases, ...r.aliases])];
  if ((r.cvss ?? -1) > (ex.cvss ?? -1) && ex.sources[0] !== "nvd") {
    ex.cvss = r.cvss;
    ex.cvssVersion = r.cvssVersion;
  }
  if (ex.severity === "unknown") ex.severity = r.severity;
  ex.published ??= r.published;
  ex.modified = [ex.modified, r.modified].filter(Boolean).sort().pop();
  if (!ex.summary && r.summary) ex.summary = r.summary;
  ex.kev ??= r.kev;
}

export async function searchVulnerabilities(query: string, opts: VulnSearchOpts = {}): Promise<VulnSearchResult> {
  const q = query.trim();
  const sources = opts.sources ?? ["nvd", "circl", "github", "kev"];
  const limit = Math.min(Math.max(opts.limit ?? 25, 1), 200);
  const timeoutMs = opts.timeoutMs ?? 25000;
  const statuses: SourceStatus[] = [];
  const map = new Map<string, VulnRecord>();
  const tasks: Promise<void>[] = [];
  const run = (name: string, fn: () => Promise<[VulnRecord[], SourceStatus]>) =>
    tasks.push(fn().then(([r, s]) => { statuses.push(s); r.forEach((x) => merge(map, x)); }).catch((e) => void statuses.push(errStatus(e, name))));
  if (sources.includes("nvd")) run("nvd", () => searchNvd(q, { ...opts, timeoutMs }));
  else statuses.push({ source: "nvd", status: "skipped", count: 0 });
  if (sources.includes("circl")) run("circl", () => searchCircl(q, { ...opts, timeoutMs }));
  if (sources.includes("github")) run("github", () => searchGithub(q, { ...opts, timeoutMs }));
  const kevP = sources.includes("kev") ? loadKev(timeoutMs) : Promise.resolve(undefined);
  await Promise.all(tasks);
  const kev = await kevP;

  if (kev) {
    const byId = new Map(kev.entries.map((e) => [e.cveID, e]));
    const ql = q.toLowerCase();
    const words = ql.split(/\s+/).filter((w) => w.length > 2);
    let added = 0;
    for (const e of kev.entries) {
      const hay = `${e.vendorProject} ${e.product} ${e.vulnerabilityName} ${e.shortDescription}`.toLowerCase();
      if (words.length && words.every((w) => hay.includes(w))) {
        if (!map.has(e.cveID)) added++;
        merge(map, { id: e.cveID, aliases: [], severity: "unknown", published: e.dateAdded, summary: `${e.vulnerabilityName}: ${e.shortDescription}`.slice(0, 600), url: `https://nvd.nist.gov/vuln/detail/${e.cveID}`, sources: ["cisa-kev"] });
      }
    }
    for (const r of map.values()) {
      const e = byId.get(r.id);
      if (e) {
        r.kev = { dateAdded: e.dateAdded, ransomware: e.knownRansomwareCampaignUse, requiredAction: e.requiredAction };
        if (!r.sources.includes("cisa-kev")) r.sources.push("cisa-kev");
      }
    }
    statuses.push({ source: "cisa-kev", status: kev.status === "ok" || kev.status === "cached" ? (added ? "ok" : kev.status) : kev.status, count: added, note: kev.version ? `catalog ${kev.version}, ${kev.entries.length} entries` : kev.note });
  }

  let results = [...map.values()];
  if (opts.sinceDays) {
    const cutoff = Date.now() - opts.sinceDays * 86400000;
    results = results.filter((r) => !r.published || Date.parse(r.published) >= cutoff || (r.modified && Date.parse(r.modified) >= cutoff && r.kev));
  }
  if (opts.minSeverity) results = results.filter((r) => SEV_RANK[r.severity] >= SEV_RANK[opts.minSeverity!]);
  const ts = (r: VulnRecord) => Date.parse(r.published ?? r.modified ?? "1970-01-01") || 0;
  const sevKey = (r: VulnRecord) => SEV_RANK[r.severity] * 100 + (r.cvss ?? 0) + (r.kev ? 1000 : 0);
  results.sort((a, b) => (opts.sort === "severity" ? sevKey(b) - sevKey(a) || ts(b) - ts(a) : ts(b) - ts(a) || sevKey(b) - sevKey(a)));
  const total = results.length;
  const notes: string[] = [];
  if (statuses.some((s) => s.status === "rate_limited")) notes.push("At least one source was rate-limited; results may be incomplete. Configure NVD_API_KEY / GITHUB_TOKEN in the server .env for higher limits.");
  if (statuses.every((s) => s.status === "error" || s.status === "rate_limited" || s.status === "skipped")) notes.push("All live sources failed — no results available right now.");
  notes.push("Keyword matching is fuzzy: verify that each CVE applies to the exact product/firmware.");
  return { query: q, results: results.slice(0, limit), sources: statuses, totalBeforeLimit: total, generatedAt: new Date().toISOString(), notes };
}

export function vulnMarkdown(r: VulnSearchResult): string {
  const icon: Record<Sev, string> = { critical: "🔴", high: "🟠", medium: "🟡", low: "🔵", none: "⚪", unknown: "⚪" };
  const lines = [
    `## Vulnerability search: “${r.query}” — ${r.results.length} shown of ${r.totalBeforeLimit}`,
    `Sources: ${r.sources.map((s) => `${s.source}=${s.status}${s.count ? `(${s.count})` : ""}`).join(", ")}`,
    "",
    ...r.results.map((v) => `- ${icon[v.severity]} **${v.id}** [${v.severity}${v.cvss !== undefined ? ` ${v.cvss}` : ""}]${v.kev ? " **KEV-exploited**" : ""} — published ${v.published?.slice(0, 10) ?? "?"}${v.modified ? `, modified ${v.modified.slice(0, 10)}` : ""} — ${v.summary.slice(0, 220)} ([link](${v.url}); via ${v.sources.join("+")})`),
    "",
    ...r.notes.map((n) => `_${n}_`),
  ];
  return lines.join("\n");
}
