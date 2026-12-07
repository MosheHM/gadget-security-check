/**
 * Headless-Chrome fetcher (puppeteer-extra + stealth). Pulls the full rendered
 * product page. For AliExpress it captures the internal PDP JSON
 * (mtop.aliexpress.pdp.pc.query) and the description document, which hold the
 * title, all properties, store card, price and full description.
 */
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { cfg, redact } from "./config.js";
import { assertPublicHttpUrl, BlockedUrlError } from "./netGuard.js";

export interface HeadlessResult {
  ok: boolean;
  status: "fetched" | "partial" | "blocked" | "error" | "unavailable";
  note: string;
  attempts: string[];
  finalUrl?: string;
  html?: string;
  bodyText?: string;
  pdp?: any; // AliExpress PDP JSON result object
  descriptionText?: string;
}

export function findChrome(): string | undefined {
  const cands = [cfg.chromePath, "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser"].filter(Boolean) as string[];
  for (const c of cands) if (existsSync(c)) return c;
  // puppeteer's own browser cache (npx @puppeteer/browsers install chrome@stable)
  for (const base of [join(homedir(), ".cache", "puppeteer", "chrome"), join(process.cwd(), "chrome")]) {
    try {
      for (const v of readdirSync(base).sort().reverse()) {
        const p = join(base, v, "chrome-linux64", "chrome");
        if (existsSync(p)) return p;
      }
    } catch {
      /* none */
    }
  }
  return undefined;
}

const DESKTOP_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const MOBILE_UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

let browserP: Promise<any> | undefined;
let idleTimer: NodeJS.Timeout | undefined;
let lock: Promise<unknown> = Promise.resolve();

async function getBrowser(): Promise<any> {
  if (!browserP) {
    browserP = (async () => {
      const { default: puppeteer } = await import("puppeteer-extra");
      const { default: Stealth } = await import("puppeteer-extra-plugin-stealth");
      (puppeteer as any).use(Stealth());
      const exe = findChrome();
      if (!exe) throw new Error("No Chrome/Chromium found (set CHROME_PATH or run: npx @puppeteer/browsers install chrome@stable)");
      return (puppeteer as any).launch({ executablePath: exe, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage", "--lang=en-US"] });
    })();
    browserP.catch(() => (browserP = undefined));
  }
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(async () => {
    const b = await browserP?.catch(() => undefined);
    browserP = undefined;
    await b?.close().catch(() => {});
  }, 90000);
  idleTimer.unref();
  return browserP;
}

export async function closeBrowser() {
  const b = await browserP?.catch(() => undefined);
  browserP = undefined;
  await b?.close().catch(() => {});
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function parseJsonp(t: string): any {
  const s = t.trim();
  if (s.startsWith("{")) return JSON.parse(s);
  const m = s.match(/^[^(]*\(([\s\S]*)\)\s*;?\s*$/);
  return m ? JSON.parse(m[1]) : undefined;
}

async function attempt(url: string, mode: "desktop" | "mobile", isAli: boolean): Promise<HeadlessResult> {
  const browser = await getBrowser();
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  let pdp: any, desc: string | undefined;
  try {
    if (mode === "mobile") {
      await page.setUserAgent(MOBILE_UA);
      await page.setViewport({ width: 412, height: 915, isMobile: true, hasTouch: true });
    } else {
      await page.setUserAgent(DESKTOP_UA);
      await page.setViewport({ width: 1366, height: 900 });
    }
    await page.setExtraHTTPHeaders({ "Accept-Language": "en-US,en;q=0.9" });
    if (isAli) {
      await page.setCookie({ name: "aep_usuc_f", value: `site=glo&c_tp=USD&region=${cfg.aliShipTo}&b_locale=en_US`, domain: ".aliexpress.com" });
    }
    let punished = false;
    let navBlocked = false;
    page.on("response", async (res: any) => {
      const u: string = res.url();
      if (/_____tmd_____\/punish|\/punish\?x5secdata/.test(u)) punished = true;
      try {
        if (/mtop\.aliexpress\.pdp\.(pc|h5|mobile|msite)[^/]*\.query|mtop\.aliexpress\.pdp\.\w+\.query/.test(u)) {
          const j = parseJsonp(await res.text());
          const r = j?.data?.result ?? j?.data;
          if (r && (r.PRODUCT_TITLE || r.GLOBAL_DATA)) pdp = r;
        } else if (/\/product\/description\//.test(u) || /desc\.htm/.test(u)) {
          desc = await res.text();
        }
      } catch {
        /* body may be unavailable for redirects */
      }
    });
    // SSRF guard for every top-level navigation (covers redirect hops inside the browser)
    await page.setRequestInterception(true);
    page.on("request", (r: any) => {
      if (!r.isNavigationRequest() || r.frame() !== page.mainFrame()) return void r.continue().catch(() => {});
      assertPublicHttpUrl(r.url())
        .then(() => r.continue())
        .catch(() => {
          navBlocked = true;
          r.abort("blockedbyclient").catch(() => {});
        });
    });
    const timeout = cfg.headlessTimeoutMs;
    if (isAli && mode === "desktop") {
      // warm-up visit to obtain anti-bot cookies before the item page
      await page.goto("https://www.aliexpress.com/", { waitUntil: "domcontentloaded", timeout }).catch(() => {});
      await sleep(3000);
    }
    // domcontentloaded + polling: AliExpress keeps long-lived connections open, so networkidle can time out
    const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout }).catch((e: any) => {
      throw new Error(`navigation: ${e?.message ?? e}`);
    });
    const deadline = Date.now() + Math.min(30000, timeout);
    for (let i = 0; Date.now() < deadline; i++) {
      await page.evaluate(() => window.scrollBy(0, 1000)).catch(() => {});
      await sleep(800);
      if (pdp && (desc || i > 8)) break;
    }
    await sleep(1000);
    const info = await page.evaluate(() => ({
      captcha: !!document.querySelector(".baxia-dialog, #baxia-dialog-content, iframe[src*='punish'], #nc_1_n1z, form[action*='captcha']"),
      notFound: /page you requested can not be found|page not found/i.test(document.body?.innerText ?? ""),
      text: (document.body?.innerText ?? "").slice(0, 60000),
      title: document.title,
    }));
    const html = await page.content();
    let descriptionText: string | undefined;
    if (desc) descriptionText = desc.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 20000);
    const status = resp?.status?.() ?? 0;
    if (navBlocked && !pdp) return { ok: false, status: "blocked", note: `headless ${mode}: navigation to a private / non-public address refused by SSRF guard`, attempts: [], finalUrl: page.url() };
    if (pdp) return { ok: true, status: "fetched", note: `headless ${mode}: product JSON captured`, attempts: [], finalUrl: page.url(), html, bodyText: info.text, pdp, descriptionText };
    if (punished && !info.captcha && info.text.length > 1500)
      return { ok: false, status: "partial", note: `headless ${mode}: anti-bot 'punish' challenge on the product API — only rendered DOM text (${info.text.length} chars) available`, attempts: [], finalUrl: page.url(), html, bodyText: info.text, descriptionText };
    if (info.captcha || (punished && !pdp)) return { ok: false, status: "blocked", note: `headless ${mode}: anti-bot captcha${punished ? " (product API answered with x5sec 'punish' challenge)" : ""}`, attempts: [], finalUrl: page.url() };
    if (info.notFound) return { ok: false, status: "partial", note: `headless ${mode}: site says page not found (item removed or region-locked)`, attempts: [], finalUrl: page.url(), bodyText: info.text };
    if (status >= 400) return { ok: false, status: "blocked", note: `headless ${mode}: HTTP ${status}`, attempts: [], finalUrl: page.url() };
    const enough = info.text.length > 1500 && !!info.title;
    return { ok: enough, status: enough ? "fetched" : "partial", note: `headless ${mode}: rendered DOM (${info.text.length} chars)`, attempts: [], finalUrl: page.url(), html, bodyText: info.text, descriptionText };
  } finally {
    await ctx.close().catch(() => {});
  }
}

/** Render a product page with retries (desktop with warm-up, then mobile). Serialised: one page at a time. */
export async function headlessFetch(url: string): Promise<HeadlessResult> {
  if (cfg.headless === "off") return { ok: false, status: "unavailable", note: "headless disabled (HEADLESS=off)", attempts: [] };
  if (!findChrome()) return { ok: false, status: "unavailable", note: "no Chrome/Chromium available", attempts: [] };
  try {
    await assertPublicHttpUrl(url);
  } catch (e: any) {
    if (e instanceof BlockedUrlError) return { ok: false, status: "blocked", note: `URL refused by SSRF guard: ${e.message}`, attempts: [] };
  }
  const run = async (): Promise<HeadlessResult> => {
    const isAli = /aliexpress\./i.test(url);
    const plan: ("desktop" | "mobile")[] = [];
    for (let i = 0; i < cfg.headlessRetries; i++) plan.push(i % 2 === 0 ? "desktop" : "mobile");
    const attempts: string[] = [];
    let best: HeadlessResult | undefined;
    for (const mode of plan) {
      try {
        const r = await attempt(url, mode, isAli);
        attempts.push(r.note);
        if (r.ok && (r.pdp || !isAli)) return { ...r, attempts };
        if (!best || (r.bodyText?.length ?? 0) > (best.bodyText?.length ?? 0)) best = r;
        if (r.status === "partial" && /not found/.test(r.note)) break; // retrying won't help
      } catch (e: any) {
        attempts.push(redact(`headless ${mode}: error ${e?.message ?? e}`));
      }
      await sleep(1500);
    }
    if (best) return { ...best, attempts };
    return { ok: false, status: "error", note: attempts[attempts.length - 1] ?? "headless failed", attempts };
  };
  const p = lock.then(run, run);
  lock = p.catch(() => undefined);
  return p;
}
