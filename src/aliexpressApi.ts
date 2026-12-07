/**
 * AliExpress Open Platform (Affiliate) — aliexpress.affiliate.productdetail.get
 * Endpoint: POST https://api-sg.aliexpress.com/sync (TOP protocol, "system" style)
 * Signing (sign_method=sha256): uppercase hex HMAC-SHA256(app_secret, concat(sorted k+v)), excluding `sign`.
 * Keys come from the server-side .env only (ALIEXPRESS_APP_KEY / ALIEXPRESS_APP_SECRET).
 */
import { createHmac } from "node:crypto";
import { cfg, redact } from "./config.js";
import type { ProductInfo } from "./fetchProduct.js";

const ENDPOINT = "https://api-sg.aliexpress.com/sync";

export function signParams(params: Record<string, string>, secret: string): string {
  const base = Object.keys(params)
    .filter((k) => k !== "sign" && params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => k + params[k])
    .join("");
  return createHmac("sha256", secret).update(base, "utf8").digest("hex").toUpperCase();
}

function gmt8Timestamp(d = new Date()): string {
  const t = new Date(d.getTime() + 8 * 3600000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}`;
}

function findProducts(o: any): any[] | undefined {
  if (!o || typeof o !== "object") return undefined;
  if (Array.isArray(o.product)) return o.product;
  if (Array.isArray(o.products)) return o.products;
  for (const v of Object.values(o)) {
    const r = findProducts(v);
    if (r) return r;
  }
  return undefined;
}

export function aliApiConfigured() {
  return !!(cfg.aliAppKey && cfg.aliAppSecret);
}

export async function fetchViaAffiliateApi(itemId: string, timeoutMs = 15000): Promise<{ ok: boolean; note: string; product?: Partial<ProductInfo> }> {
  if (!aliApiConfigured()) return { ok: false, note: "AliExpress API keys not configured" };
  const params: Record<string, string> = {
    app_key: cfg.aliAppKey!,
    method: "aliexpress.affiliate.productdetail.get",
    sign_method: "sha256",
    timestamp: gmt8Timestamp(),
    format: "json",
    v: "2.0",
    simplify: "true",
    product_ids: itemId,
    target_currency: cfg.aliTargetCurrency,
    target_language: cfg.aliTargetLanguage,
    country: cfg.aliShipTo,
  };
  if (cfg.aliTrackingId) params.tracking_id = cfg.aliTrackingId;
  params.sign = signParams(params, cfg.aliAppSecret!);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(ENDPOINT, { method: "POST", body: new URLSearchParams(params), headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" }, signal: ctrl.signal, redirect: "error" });
    const data: any = await res.json();
    if (data.error_response) return { ok: false, note: redact(`API error: ${data.error_response.code ?? ""} ${data.error_response.msg ?? data.error_response.sub_msg ?? ""}`.trim()) };
    const prods = findProducts(data);
    const p = prods?.[0];
    if (!p) return { ok: false, note: "API returned no product (item not in affiliate program or wrong id)" };
    const specs: Record<string, string> = {};
    for (const k of ["first_level_category_name", "second_level_category_name", "evaluate_rate", "lastest_volume", "shop_id", "ship_to_days"]) if (p[k] !== undefined) specs[k] = String(p[k]);
    const rating = parseFloat(String(p.evaluate_rate ?? "").replace("%", ""));
    return {
      ok: true,
      note: "AliExpress Affiliate API",
      product: {
        title: p.product_title,
        category: [p.first_level_category_name, p.second_level_category_name].filter(Boolean).join(" > ") || undefined,
        price: p.target_sale_price ? `${p.target_sale_price_currency ?? ""} ${p.target_sale_price}`.trim() : undefined,
        priceUsd: (p.target_sale_price_currency ?? "USD") === "USD" && p.target_sale_price ? parseFloat(p.target_sale_price) : undefined,
        seller: p.shop_name ?? (p.shop_id ? `shop ${p.shop_id}` : undefined),
        sellerRating: Number.isFinite(rating) ? (rating / 100) * 5 : undefined,
        specs,
      },
    };
  } catch (e: any) {
    return { ok: false, note: redact(`API request failed: ${e?.name === "AbortError" ? "timeout" : e?.message ?? e}`) };
  } finally {
    clearTimeout(t);
  }
}
