import {
  BANDS, CATEGORIES, COMPONENTS, LIVE_RULES, CATEGORY_LIVE_QUERIES, DEFAULT_BASE_SCORE, GENERIC_BRAND_PATTERNS, METADATA_RULES, REFERENCES,
  REPUTABLE_BRANDS, REPUTABLE_BRAND_WEIGHT, SIGNALS, type Category, type IssueTemplate, type Severity,
} from "./heuristics.js";
import type { FetchResult, ProductInfo } from "./fetchProduct.js";
import { searchVulnerabilities, type VulnRecord } from "./vulnSearch.js";

export type Band = "low" | "medium" | "high";
export type Confidence = "low" | "medium" | "high";

export interface ScoredIssue {
  id: string;
  severity: Severity;
  title: string;
  explanation: string;
  mitigation?: string;
  source: "category" | "signal" | "metadata";
  matched?: string; // the text that triggered it
  weight?: number;
  references: { title: string; url: string; ids?: string[] }[];
}

export interface ScoreResult {
  score: number;
  band: Band;
  confidence: Confidence;
  basis: string;
  category: { id: string; label: string; matchedKeywords: string[] } | null;
  product: ProductInfo;
  fetch: { status: string; note: string; httpStatus?: number };
  issues: ScoredIssue[];
  positives: ScoredIssue[];
  breakdown: { label: string; delta: number }[];
  cves: string[];
  generalAdvice: string[];
  disclaimer: string;
  components: { id: string; query: string; kind: string; matched: string }[];
  live?: LiveSummary;
}

export interface LiveComponentResult {
  component: string;
  query: string;
  delta: number;
  freshHighCritical: { id: string; severity: string; cvss?: number; published?: string; url: string; kev: boolean }[];
  kev: string[];
  totalMatches: number;
  sources: string;
}
export interface LiveSummary {
  status: "ok" | "partial" | "skipped" | "error";
  note: string;
  delta: number;
  components: LiveComponentResult[];
}

const rx = (s: string) => new RegExp(s, "i");

function resolveRefs(keys?: string[]) {
  return (keys ?? []).map((k) => REFERENCES[k]).filter(Boolean).map((r) => ({ ...r }));
}

function toIssue(t: IssueTemplate, source: ScoredIssue["source"], extra: Partial<ScoredIssue> = {}): ScoredIssue {
  return { id: t.id, severity: t.severity, title: t.title, explanation: t.explanation, mitigation: t.mitigation, source, references: resolveRefs(t.refs), ...extra };
}

export function productText(p: ProductInfo): string {
  return [p.title, p.description, p.category, p.brand, p.appName, p.seller, ...Object.entries(p.specs).map(([k, v]) => `${k}: ${v}`), p.url && decodeURIComponent(p.url), p.fullDescription?.slice(0, 30000)]
    .filter(Boolean)
    .join(" \n ");
}

export function detectCategory(text: string, hint?: string): { cat: Category; matched: string[] } | null {
  let best: { cat: Category; matched: string[] } | null = null;
  for (const cat of CATEGORIES) {
    const src = hint ? `${hint} ${hint} ${text}` : text; // a user-supplied category counts double
    const matched = cat.keywords.filter((k) => rx(k).test(src));
    if (matched.length && (!best || matched.length > best.matched.length)) best = { cat, matched };
  }
  return best;
}

export function detectComponents(text: string) {
  const out: { id: string; query: string; kind: string; matched: string }[] = [];
  for (const c of COMPONENTS) {
    const m = c.patterns.map((pt) => text.match(rx(pt))).find(Boolean);
    if (m) out.push({ id: c.id, query: c.query, kind: c.kind, matched: m[0] });
  }
  return out;
}

export function score(fr: FetchResult, opts: { userSupplied: boolean }): ScoreResult {
  const p = fr.product;
  const text = productText(p);
  const breakdown: { label: string; delta: number }[] = [];
  const issues: ScoredIssue[] = [];
  const positives: ScoredIssue[] = [];

  const det = detectCategory(text, p.category);
  let s = det ? det.cat.baseScore : DEFAULT_BASE_SCORE;
  breakdown.push({ label: det ? `Category base: ${det.cat.label}` : "Unknown category base", delta: s });
  if (det) for (const t of det.cat.issues) issues.push(toIssue(t, "category"));

  for (const sig of SIGNALS) {
    if (sig.categories && (!det || !sig.categories.includes(det.cat.id))) continue;
    const hit = sig.patterns.map((pt) => text.match(rx(pt))).find(Boolean);
    if (!hit) continue;
    s += sig.weight;
    breakdown.push({ label: `Signal ${sig.id} ("${hit[0]}")`, delta: sig.weight });
    const iss = toIssue(sig.issue, "signal", { matched: hit[0], weight: sig.weight });
    (sig.weight < 0 ? positives : issues).push(iss);
  }

  // Brand
  const brandText = `${p.brand ?? ""} ${p.title ?? ""}`.toLowerCase();
  const reputable = REPUTABLE_BRANDS.find((b) => brandText.includes(b));
  if (reputable) {
    s += REPUTABLE_BRAND_WEIGHT;
    breakdown.push({ label: `Known brand with update track record (${reputable})`, delta: REPUTABLE_BRAND_WEIGHT });
    positives.push({ id: "pos-brand", severity: "info", title: `Recognised brand: ${reputable}`, explanation: "Vendor has a public update / security-response history. Marketplace units can still be grey-market or counterfeit — verify the seller is the official store.", source: "metadata", references: [] });
  } else if (p.title && (!p.brand || GENERIC_BRAND_PATTERNS.some((g) => rx(g).test(`brand: ${p.brand ?? ""} ${text}`)))) {
    s += METADATA_RULES.unknownBrandWeight;
    breakdown.push({ label: "No / generic brand", delta: METADATA_RULES.unknownBrandWeight });
    issues.push({ id: "meta-generic-brand", severity: "medium", title: "No identifiable brand / white-label product", explanation: "White-label devices share firmware/SDKs across many resellers (as with Eken doorbells sold under 10+ names), so nobody is accountable for patches.", source: "metadata", references: resolveRefs(["eken_doorbells", "badbox2_fbi"]) });
  }

  // Price
  if (det && p.priceUsd !== undefined) {
    const floor = METADATA_RULES.veryCheapUsd[det.cat.id];
    if (floor && p.priceUsd < floor) {
      s += METADATA_RULES.veryCheapWeight;
      breakdown.push({ label: `Very cheap for category (< $${floor})`, delta: METADATA_RULES.veryCheapWeight });
      issues.push({ id: "meta-very-cheap", severity: "low", title: `Price ~$${p.priceUsd.toFixed(2)} is at the bottom of the category`, explanation: "Rock-bottom pricing correlates with no-name SoC reference firmware, no security budget and no updates.", source: "metadata", references: [] });
    }
  }

  // Seller rating
  if (p.sellerRating !== undefined && p.sellerRating < METADATA_RULES.lowRatingThreshold) {
    s += METADATA_RULES.lowRatingWeight;
    breakdown.push({ label: `Low seller rating (${p.sellerRating.toFixed(1)}/5)`, delta: METADATA_RULES.lowRatingWeight });
    issues.push({ id: "meta-low-rating", severity: "low", title: "Low seller rating", explanation: "Weak seller reputation increases odds of counterfeit or re-flashed units.", source: "metadata", references: [] });
  }

  s = Math.max(0, Math.min(100, Math.round(s)));
  const band: Band = s >= BANDS.high ? "high" : s >= BANDS.medium ? "medium" : "low";

  const fetched = fr.status === "fetched";
  const confidence: Confidence = det && (fetched || opts.userSupplied) ? "medium" : "low";
  const basis = fetched
    ? "Category/metadata heuristics applied to the parsed product page. No device was inspected."
    : opts.userSupplied
      ? "Category/metadata heuristics applied to details you supplied" + (fr.status !== "skipped" ? ` (page not usable: ${fr.note}).` : ".") + " No device was inspected."
      : `Product page could not be used (${fr.note}). Score is inferred from the URL only — supply title/specs for a better estimate.`;

  const sevOrder: Severity[] = ["critical", "high", "medium", "low", "info"];
  issues.sort((a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity));
  const cves = [...new Set(issues.flatMap((i) => i.references.flatMap((r) => r.ids ?? [])).filter((id) => id.startsWith("CVE-")))].sort();

  return {
    components: detectComponents(text),
    score: s,
    band,
    confidence,
    basis,
    category: det ? { id: det.cat.id, label: det.cat.label, matchedKeywords: det.matched } : null,
    product: p,
    fetch: { status: fr.status, note: fr.note, httpStatus: fr.httpStatus },
    issues,
    positives,
    breakdown,
    cves,
    generalAdvice: [
      "Put the device on a separate IoT/guest network, never on the LAN with your work laptop.",
      "Change every default password at first setup; scan the device (nmap) for Telnet/SSH/HTTP admin.",
      "Block or monitor its Internet egress (DNS logs / firewall) — unexpected destinations are a red flag.",
      "Check for firmware updates on day one and note whether the vendor publishes a support period.",
    ],
    disclaimer:
      "Heuristic risk estimate based on product category, listing text and documented research on similar devices — not a penetration test. CVEs listed apply to device families/SDKs with similar characteristics, not necessarily to this exact product.",
  };
}

const bandOf = (s: number): Band => (s >= BANDS.high ? "high" : s >= BANDS.medium ? "medium" : "low");

/** Cross-reference detected chipsets/SDKs/apps/brand against live CVE sources and bump the score. */
export async function applyLiveCves(r: ScoreResult, opts: { brand?: string; enabled: boolean }): Promise<ScoreResult> {
  if (!opts.enabled) {
    r.live = { status: "skipped", note: "live CVE cross-reference disabled", delta: 0, components: [] };
    return r;
  }
  const comps = [...r.components];
  const brand = opts.brand?.trim();
  if (brand && brand.length > 2 && !GENERIC_BRAND_PATTERNS.some((g) => rx(g).test(`brand: ${brand}`)) && !/^noenname|^none$|^other$/i.test(brand) && !comps.some((c) => c.query.toLowerCase() === brand.toLowerCase())) {
    comps.push({ id: `brand:${brand.toLowerCase()}`, query: brand, kind: "brand", matched: brand });
  }
  const catQ = r.category?.id ? CATEGORY_LIVE_QUERIES[r.category.id] : undefined;
  if (!comps.length && catQ) comps.push({ id: `category:${r.category!.id}`, query: catQ, kind: "category", matched: catQ });
  const chosen = comps.slice(0, LIVE_RULES.maxComponents);
  if (!chosen.length) {
    r.live = { status: "skipped", note: "no chipset/SDK/app/brand detected to cross-reference", delta: 0, components: [] };
    return r;
  }
  const cutoff = Date.now() - LIVE_RULES.recentDays * 86400000;
  const timer = new Promise<"timeout">((res) => setTimeout(() => res("timeout"), LIVE_RULES.timeoutMs).unref());
  const results: LiveComponentResult[] = [];
  let failures = 0;
  await Promise.race([
    Promise.all(
      chosen.map(async (c) => {
        try {
          const v = await searchVulnerabilities(c.query, { limit: 200, timeoutMs: 20000 });
          const okSources = v.sources.filter((s) => s.status === "ok" || s.status === "cached" || s.status === "empty");
          if (!okSources.length) failures++;
          const fresh = v.results.filter((x: VulnRecord) => (x.severity === "critical" || x.severity === "high") && x.published && Date.parse(x.published) >= cutoff);
          const kev = v.results.filter((x) => x.kev).map((x) => x.id);
          let delta = Math.min(LIVE_RULES.maxPerComponent, fresh.length * LIVE_RULES.perFreshHighOrCritical);
          if (kev.length) delta += LIVE_RULES.kevBonus;
          if (c.kind === "category") delta = Math.round(delta / 2); // generic query: weaker evidence
          results.push({
            component: c.id,
            query: c.query,
            delta,
            freshHighCritical: fresh.slice(0, 5).map((x) => ({ id: x.id, severity: x.severity, cvss: x.cvss, published: x.published, url: x.url, kev: !!x.kev })),
            kev: kev.slice(0, 10),
            totalMatches: v.totalBeforeLimit,
            sources: v.sources.map((s) => `${s.source}=${s.status}`).join(", "),
          });
        } catch {
          failures++;
        }
      }),
    ),
    timer,
  ]);
  let total = 0;
  for (const lc of results) {
    if (!lc.delta) continue;
    const add = Math.min(lc.delta, LIVE_RULES.maxTotal - total);
    if (add <= 0) break;
    total += add;
    r.breakdown.push({ label: `Live CVEs for ${lc.query} (${lc.freshHighCritical.length} fresh high/critical${lc.kev.length ? `, ${lc.kev.length} KEV` : ""})`, delta: add });
    r.issues.push({
      id: `live-${lc.component}`,
      severity: lc.kev.length ? "critical" : "high",
      title: `Live: ${lc.kev.length ? "known-exploited (CISA KEV) and " : ""}recent high/critical CVEs for “${lc.query}”`,
      explanation: `Live search found ${lc.totalMatches} matching records. Fresh (≤${LIVE_RULES.recentDays}d) high/critical: ${lc.freshHighCritical.map((x) => `${x.id}${x.cvss ? ` (${x.cvss})` : ""}`).join(", ") || "none"}${lc.kev.length ? `. KEV: ${lc.kev.slice(0, 5).join(", ")}` : ""}. Keyword match: verify it applies to this exact device and firmware.`,
      mitigation: "Check the vendor's firmware changelog for these CVE ids before buying; prefer models with fixed firmware.",
      source: "signal",
      matched: lc.query,
      weight: add,
      references: [...lc.freshHighCritical.slice(0, 3).map((x) => ({ title: `${x.id} (${x.severity})`, url: x.url, ids: [x.id] })), ...(lc.kev.length ? [{ title: "CISA KEV catalog", url: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog", ids: lc.kev.slice(0, 3) }] : [])],
    });
  }
  r.score = Math.max(0, Math.min(100, r.score + total));
  r.band = bandOf(r.score);
  const sevOrder: Severity[] = ["critical", "high", "medium", "low", "info"];
  r.issues.sort((a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity));
  r.cves = [...new Set([...r.cves, ...r.issues.flatMap((i) => i.references.flatMap((x) => x.ids ?? [])).filter((id) => id.startsWith("CVE-"))])].sort();
  const done = results.length;
  r.live = {
    status: done === chosen.length && !failures ? "ok" : done ? "partial" : "error",
    note: `queried ${chosen.map((c) => c.query).join(", ")}${done < chosen.length ? ` (${chosen.length - done} timed out)` : ""}${failures ? `, ${failures} with all sources failing` : ""}`,
    delta: total,
    components: results,
  };
  return r;
}

export function toMarkdown(r: ScoreResult): string {
  const icon = r.band === "high" ? "🔴" : r.band === "medium" ? "🟠" : "🟢";
  const lines = [
    `## ${icon} Security risk ${r.score}/100 — ${r.band.toUpperCase()} (confidence: ${r.confidence})`,
    `**Product:** ${r.product.title ?? "(unknown title)"}${r.product.seller ? ` — seller: ${r.product.seller}` : ""}${r.product.price ? ` — ${r.product.price}` : ""}`,
    `**Category:** ${r.category?.label ?? "not detected"}`,
    `**Basis:** ${r.basis}`,
    "",
    "### Issues",
    ...r.issues.map((i) => `- **[${i.severity}] ${i.title}** — ${i.explanation}${i.mitigation ? `\n  - _Mitigation:_ ${i.mitigation}` : ""}${i.references.length ? `\n  - _Refs:_ ${i.references.map((x) => x.url).join(" , ")}` : ""}`),
  ];
  if (r.positives.length) lines.push("", "### Positive signals", ...r.positives.map((i) => `- ${i.title}`));
  if (r.cves.length) lines.push("", `**Related CVEs (device families/SDKs):** ${r.cves.join(", ")}`);
  if (r.components.length) lines.push(`**Detected components:** ${r.components.map((c) => `${c.query} (${c.kind})`).join(", ")}`);
  if (r.live) lines.push(`**Live CVE cross-reference:** ${r.live.status} — ${r.live.note}${r.live.delta ? ` → +${r.live.delta} points` : ""}`);
  lines.push("", "### Before you plug it in", ...r.generalAdvice.map((a) => `- ${a}`), "", `_${r.disclaimer}_`);
  return lines.join("\n");
}
