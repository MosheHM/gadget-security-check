/**
 * Best-effort product page fetch + parse.
 * AliExpress (and Temu/Amazon) often serve client-rendered pages or bot
 * challenges; we never throw — we return what we got plus a status.
 */
import * as cheerio from "cheerio";
import { cfg } from "./config.js";
import { headlessFetch, type HeadlessResult } from "./headless.js";
import { aliApiConfigured, fetchViaAffiliateApi } from "./aliexpressApi.js";
import { safeFetchHtml, assertPublicHttpUrl, BlockedUrlError } from "./netGuard.js";

export interface ProductInfo {
  url?: string;
  site?: string;
  itemId?: string;
  title?: string;
  description?: string;
  category?: string;
  brand?: string;
  seller?: string;
  sellerRating?: number; // normalised 0-5 when available
  price?: string;
  priceUsd?: number;
  specs: Record<string, string>;
  appName?: string;
  /** Full description text (seller description document / rendered page). */
  fullDescription?: string;
  storeUrl?: string;
  soldCount?: string;
}

export type FetchStatus = "fetched" | "partial" | "blocked" | "error" | "skipped";

export interface FetchAttempt {
  method: "affiliate-api" | "http" | "headless";
  status: string;
  note: string;
}

export interface FetchResult {
  status: FetchStatus;
  method?: FetchAttempt["method"];
  attempts?: FetchAttempt[];
  httpStatus?: number;
  finalUrl?: string;
  note: string;
  product: ProductInfo;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

export function inferFromUrl(raw: string): ProductInfo {
  const info: ProductInfo = { url: raw, specs: {} };
  try {
    const u = new URL(raw);
    info.site = u.hostname.replace(/^www\./, "");
    const ali = u.pathname.match(/\/item\/(\d+)\.html/);
    if (ali) info.itemId = ali[1];
    // Slug words (Amazon / Temu / Banggood / AliExpress SEO URLs) → pseudo-title
    const words = decodeURIComponent(u.pathname)
      .split(/[\/\-_.+]+/)
      .filter((w) => /[a-z]/i.test(w) && w.length > 2 && !/^(item|html|dp|product|goods|www|gp)$/i.test(w));
    if (words.length >= 2) info.title = words.join(" ");
    const q = u.searchParams.get("keywords") || u.searchParams.get("SearchText") || u.searchParams.get("k");
    if (q) info.title = [info.title, q].filter(Boolean).join(" ");
  } catch {
    /* not a URL */
  }
  return info;
}

function toUsd(price: string | undefined): number | undefined {
  if (!price) return undefined;
  const m = price.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  if (/US\s*\$|\$|USD/i.test(price)) return n;
  if (/€|EUR/i.test(price)) return n * 1.08;
  if (/₪|ILS|NIS/i.test(price)) return n * 0.27;
  if (/£|GBP/i.test(price)) return n * 1.27;
  return undefined;
}

function jsonStr(html: string, key: string): string | undefined {
  const m = html.match(new RegExp(`"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.){2,300})"`));
  if (!m) return undefined;
  try {
    return JSON.parse(`"${m[1]}"`);
  } catch {
    return m[1];
  }
}

export function parseHtml(html: string, base: ProductInfo): { product: ProductInfo; blocked: boolean } {
  const $ = cheerio.load(html);
  const p: ProductInfo = { ...base, specs: { ...base.specs } };
  const blocked =
    /captcha|punish|x5secdata|baxia-dialog|Robot Check|Access Denied|unusual traffic/i.test(html.slice(0, 200000)) &&
    !$('meta[property="og:title"]').attr("content");

  const og = (k: string) => $(`meta[property="og:${k}"]`).attr("content")?.trim() || undefined;
  const title = og("title") || jsonStr(html, "subject") || $("h1").first().text().trim() || $("title").text().trim();
  if (title) p.title = title;
  const desc = og("description") || $('meta[name="description"]').attr("content")?.trim();
  if (desc) p.description = desc;

  // JSON-LD Product
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const data = JSON.parse($(el).text());
      const items = Array.isArray(data) ? data : [data];
      for (const d of items) {
        if (d && (d["@type"] === "Product" || d["@type"]?.includes?.("Product"))) {
          p.title ||= d.name;
          p.description ||= d.description;
          if (d.brand) p.brand = typeof d.brand === "string" ? d.brand : d.brand.name;
          if (d.category) p.category = d.category;
          const offer = Array.isArray(d.offers) ? d.offers[0] : d.offers;
          if (offer?.price) p.price = `${offer.priceCurrency ?? ""} ${offer.price}`.trim();
          if (d.aggregateRating?.ratingValue) p.sellerRating = parseFloat(d.aggregateRating.ratingValue);
        }
      }
    } catch {
      /* ignore */
    }
  });

  // AliExpress embedded state (best effort; keys change often)
  p.seller ||= jsonStr(html, "storeName") || jsonStr(html, "sellerName");
  p.price ||= jsonStr(html, "formatedActivityPrice") || jsonStr(html, "formatedAmount") || jsonStr(html, "formatedPrice");
  const fb = jsonStr(html, "positiveRate");
  if (fb && !p.sellerRating) {
    const n = parseFloat(fb);
    if (!isNaN(n)) p.sellerRating = n > 5 ? (n / 100) * 5 : n;
  }
  const re = /"attrName"\s*:\s*"([^"]{1,80})"\s*,\s*(?:"[^"]*"\s*:\s*[^,]*,\s*)*?"attrValue"\s*:\s*"([^"]{0,200})"/g;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(html)) && n < 60) {
    p.specs[m[1]] = m[2];
    n++;
  }
  // Generic spec tables
  $("table tr").each((_, tr) => {
    const cells = $(tr).find("th,td");
    if (cells.length === 2 && Object.keys(p.specs).length < 80) {
      const k = $(cells[0]).text().trim().slice(0, 80);
      const v = $(cells[1]).text().trim().slice(0, 200);
      if (k && v) p.specs[k] = v;
    }
  });
  const brandSpec = Object.entries(p.specs).find(([k]) => /brand/i.test(k));
  if (brandSpec && !p.brand) p.brand = brandSpec[1];
  p.priceUsd = toUsd(p.price);
  return { product: p, blocked };
}

export async function fetchProduct(url: string, timeoutMs = 12000): Promise<FetchResult> {
  const base = inferFromUrl(url);
  try {
    const res = await safeFetchHtml(url, { headers: { "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html,application/xhtml+xml" } }, timeoutMs);
    const html = res.html;
    if (!res.ok) {
      return { status: "blocked", httpStatus: res.status, finalUrl: res.finalUrl, note: `HTTP ${res.status} from site`, product: base };
    }
    const { product, blocked } = parseHtml(html, base);
    const gotTitle = !!product.title && product.title !== base.title;
    if (blocked) return { status: "blocked", httpStatus: res.status, finalUrl: res.finalUrl, note: "Bot-challenge / captcha page returned", product: base };
    if (!gotTitle) {
      return {
        status: "partial",
        httpStatus: res.status,
        finalUrl: res.finalUrl,
        note: "Page fetched but product data is client-side rendered / empty; only URL-level inference available",
        product,
      };
    }
    return { status: "fetched", httpStatus: res.status, finalUrl: res.finalUrl, note: "Product page parsed", product };
  } catch (e: any) {
    if (e instanceof BlockedUrlError) return { status: "blocked", note: `URL refused by SSRF guard: ${e.message}`, product: base };
    return { status: "error", note: `Fetch failed: ${e?.name === "AbortError" ? "timeout" : e?.message ?? e}`, product: base };
  }
}


/** Parse AliExpress PDP JSON (mtop.aliexpress.pdp.pc.query → data.result). */
export function parseAliPdp(r: any, base: ProductInfo): ProductInfo {
  const p: ProductInfo = { ...base, specs: { ...base.specs } };
  p.title = r.PRODUCT_TITLE?.text?.trim() || r.GLOBAL_DATA?.globalData?.subject || p.title;
  for (const a of [...(r.PRODUCT_PROP_PC?.showedProps ?? []), ...(r.PRODUCT_PROP_PC?.outerProps ?? []), ...(r.PRODUCT_PROP?.props ?? [])]) {
    if (a?.attrName) p.specs[a.attrName] = String(a.attrValue ?? "");
  }
  const brand = Object.entries(p.specs).find(([k]) => /brand/i.test(k));
  if (brand) p.brand = brand[1];
  const shop = r.SHOP_CARD_PC ?? r.SHOP_CARD ?? {};
  if (shop.storeName) p.seller = shop.storeName;
  if (shop.storeHomePage) p.storeUrl = shop.storeHomePage;
  const pos = parseFloat(String(shop.sellerPositiveRate ?? "").replace("%", ""));
  if (Number.isFinite(pos)) p.sellerRating = (pos / 100) * 5;
  for (const b of shop.benefitInfoList ?? []) if (b?.title) p.specs[`Store ${b.title}`] = String(b.value);
  const tp = r.PRICE?.targetSkuPriceInfo;
  const price = tp?.salePriceString ?? tp?.salePrice?.formatedAmount ?? tp?.originalPrice?.formatedAmount;
  if (price) p.price = price;
  const cur = tp?.salePrice?.currency ?? tp?.originalPrice?.currency;
  const val = tp?.salePrice?.value ?? (price ? parseFloat(String(price).replace(/[^0-9.]/g, "")) : undefined);
  if ((cur === "USD" || /US\s*\$/.test(price ?? "")) && Number.isFinite(val)) p.priceUsd = val;
  else p.priceUsd = toUsd(price);
  if (r.PC_RATING?.otherText) p.soldCount = r.PC_RATING.otherText;
  const g = r.GLOBAL_DATA?.globalData ?? {};
  if (g.categoryPath) p.specs["AliExpress category path"] = String(g.categoryPath);
  if (r.DESC?.pcDescUrl) p.specs["Description URL"] = r.DESC.pcDescUrl;
  if (r.DESC?.instructionInfo?.mediaUrl) p.specs["User manual"] = r.DESC.instructionInfo.mediaUrl;
  return p;
}

function mergeHeadless(h: HeadlessResult, base: ProductInfo): ProductInfo {
  let p: ProductInfo = { ...base, specs: { ...base.specs } };
  if (h.html) p = parseHtml(h.html, p).product;
  if (h.pdp) p = parseAliPdp(h.pdp, p);
  const desc = [h.descriptionText, !h.pdp ? h.bodyText : undefined].filter(Boolean).join("\n\n");
  if (desc) p.fullDescription = desc.slice(0, 30000);
  if (!p.description && p.fullDescription) p.description = p.fullDescription.slice(0, 500);
  return p;
}

/**
 * Full product fetch: AliExpress Affiliate API (if keys) → plain HTTP → headless Chrome.
 * Never throws; returns the best data plus every attempt made.
 */
export async function fetchProductFull(url: string): Promise<FetchResult> {
  const base = inferFromUrl(url);
  const attempts: FetchAttempt[] = [];
  let product = base;
  let status: FetchStatus = "error";
  let method: FetchAttempt["method"] | undefined;
  let httpStatus: number | undefined;
  let finalUrl: string | undefined;
  const isAli = /aliexpress\./i.test(base.site ?? "");

  try {
    await assertPublicHttpUrl(url);
  } catch (e: any) {
    if (e instanceof BlockedUrlError) return { status: "blocked", note: `URL refused by SSRF guard: ${e.message}`, product: base, attempts: [{ method: "http", status: "blocked", note: `URL refused by SSRF guard: ${e.message}` }] };
  }

  // 1) Official API (only when keys are configured server-side)
  if (isAli && base.itemId) {
    if (aliApiConfigured()) {
      const a = await fetchViaAffiliateApi(base.itemId, cfg.fetchTimeoutMs);
      attempts.push({ method: "affiliate-api", status: a.ok ? "fetched" : "error", note: a.note });
      if (a.ok && a.product) {
        product = { ...product, ...a.product, specs: { ...product.specs, ...(a.product.specs ?? {}) } };
        status = "partial"; // API lacks full description/specs → still try the page
        method = "affiliate-api";
      }
    } else attempts.push({ method: "affiliate-api", status: "skipped", note: "ALIEXPRESS_APP_KEY/SECRET not set" });
  }

  // 2) Plain HTTP (fast; works for many non-AliExpress sites)
  const h = await fetchProduct(url, cfg.fetchTimeoutMs);
  attempts.push({ method: "http", status: h.status, note: h.note });
  httpStatus = h.httpStatus;
  finalUrl = h.finalUrl;
  if (h.status === "fetched") {
    product = method === "affiliate-api" ? { ...h.product, ...stripUndef(product), specs: { ...h.product.specs, ...product.specs } } : h.product;
    status = "fetched";
    method ??= "http";
  }

  // 3) Headless browser for JS-rendered pages (AliExpress always; others if HTTP wasn't enough)
  const needHeadless = cfg.headless === "on" || (cfg.headless === "auto" && (isAli || h.status !== "fetched"));
  if (needHeadless) {
    const r = await headlessFetch(url);
    attempts.push({ method: "headless", status: r.status, note: [r.note, ...(r.attempts.length > 1 ? [`(${r.attempts.join(" | ")})`] : [])].join(" ") });
    if (r.status === "fetched" || (r.status === "partial" && r.bodyText)) {
      const merged = mergeHeadless(r, product);
      product = merged;
      finalUrl = r.finalUrl ?? finalUrl;
      if (r.status === "fetched") {
        status = "fetched";
        method = "headless";
      } else if (status !== "fetched") status = "partial";
    } else if (status === "error") status = r.status === "blocked" ? "blocked" : h.status;
  } else if (status === "error") status = h.status;

  if (status === "error" && method === "affiliate-api") status = "partial";
  const note = attempts.map((a) => `${a.method}: ${a.status} — ${a.note}`).join("; ");
  return { status, method, attempts, httpStatus, finalUrl, note, product };
}

function stripUndef<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")) as Partial<T>;
}
