import data from "@/lib/heuristics-data.json";
import { oneClickLinks, REPO, MCP_URL } from "@/lib/install";
import { HeroPlayer } from "@/components/HeroPlayer";
import { InstallTabs } from "@/components/InstallTabs";
import { RevealObserver } from "@/components/RevealObserver";
import { TryIt } from "@/components/TryIt";

const STORES = ["AliExpress", "Amazon", "Temu", "eBay", "Shein", "Banggood", "Wish"];
const SEV_DOT: Record<string, string> = { critical: "#ef4444", high: "#f97316", medium: "#fbbf24", low: "#60a5fa", info: "#34d399" };

const STEPS = [
  { n: "01", title: "Paste a link", body: "Give your AI assistant a product link from any shop, or just the listing title and specs. Nothing to configure." },
  { n: "02", title: "It checks the listing", body: `The server matches ${data.categories.length} device categories and 21 signals against ${data.referenceCount} documented research sources, reading only public product pages.` },
  { n: "03", title: "You get a verdict", body: "A 0-100 risk score, the red flags with practical mitigations, and live CVEs from NVD, CIRCL, GitHub advisories and CISA KEV, as a card right in the chat." },
];

const STATS = [
  { v: String(data.categories.length), l: "device categories" },
  { v: "21", l: "risk signals" },
  { v: String(data.referenceCount), l: "research references" },
  { v: "4", l: "live CVE sources" },
  { v: "6", l: "read-only tools" },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-mint">{children}</p>;
}

export default function Home() {
  const links = oneClickLinks();
  return (
    <>
      <RevealObserver />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-ink/75 backdrop-blur-xl">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a href="#top" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 2.5 4.5 5.5v5.7c0 4.6 3.1 8.7 7.5 10.3 4.4-1.6 7.5-5.7 7.5-10.3V5.5L12 2.5Z" fill="#047857" />
              <path d="m8.6 12.2 2.5 2.5 4.4-5" stroke="#ecfdf5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span>Gadget Security Check</span>
          </a>
          <div className="flex items-center gap-1 text-sm">
            <a href="#how" className="hidden rounded-lg px-3 py-2 text-muted transition hover:text-text md:block">How it works</a>
            <a href="#checks" className="hidden rounded-lg px-3 py-2 text-muted transition hover:text-text md:block">What it checks</a>
            <a href="#try" className="hidden rounded-lg px-3 py-2 text-muted transition hover:text-text md:block">Try it</a>
            <a href={REPO} className="hidden rounded-lg px-3 py-2 text-muted transition hover:text-text sm:block" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a href="#install" className="ml-1 rounded-xl bg-brand px-4 py-2 font-semibold text-white transition hover:bg-brand-hover">Install</a>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* HERO */}
        <section id="top" className="relative isolate overflow-hidden">
          <div className="bg-ambient" aria-hidden="true" />
          <div className="bg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.02fr_1fr] lg:gap-14 lg:pb-28 lg:pt-24">
            <div>
              <p className="animate-rise inline-flex items-center gap-2 rounded-full border border-glow/30 bg-brand/20 px-3.5 py-1.5 text-xs font-medium text-mint">
                <span className="size-1.5 rounded-full bg-glow shadow-[0_0_10px_2px_rgba(52,211,153,0.8)]" aria-hidden="true" />
                Free MCP server · open source · no sign-up
              </p>
              <h1 className="animate-rise mt-6 text-balance text-[2.6rem] font-bold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[4.1rem]" style={{ animationDelay: "80ms" }}>
                Is that $15 gadget <span className="text-gradient">safe to plug in?</span>
              </h1>
              <p className="animate-rise mt-6 max-w-xl text-lg leading-relaxed text-muted" style={{ animationDelay: "160ms" }}>
                Gadget Security Check gives your AI assistant a <strong className="font-semibold text-text">0-100 risk score</strong> for cheap cameras, smart plugs, CarPlay dongles and more, backed by <strong className="font-semibold text-text">live CVE data</strong>. Ask before you buy, or before you connect it to your Wi-Fi.
              </p>
              <div className="animate-rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
                <a href="#install" className="rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white shadow-[0_0_44px_-8px_rgba(52,211,153,0.7)] transition hover:bg-brand-hover">
                  Add it to your AI
                </a>
                <a href="#try" className="rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-base font-semibold transition hover:border-glow/50 hover:bg-white/[0.08]">
                  Try it live
                </a>
              </div>
              <ul className="animate-rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted" style={{ animationDelay: "320ms" }}>
                {["MIT licensed", "Read-only tools", "No account, no tracking", "Works in 20+ clients"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="animate-rise mx-auto w-full max-w-[34rem] lg:max-w-none" style={{ animationDelay: "200ms" }}>
              <div className="animate-float">
                <HeroPlayer />
              </div>
              <p className="mt-3 text-center text-xs text-muted">Real result from the live server for a $15.99 wireless CarPlay adapter: 74/100, high risk.</p>
            </div>
          </div>
        </section>

        {/* STATS */}
        <section aria-label="At a glance" className="border-y border-white/[0.07] bg-white/[0.02]">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-5 py-8 sm:grid-cols-3 lg:grid-cols-5">
            {STATS.map((s, i) => (
              <div key={s.l} data-reveal style={{ ["--d" as string]: `${i * 70}ms` }} className="text-center">
                <dt className="sr-only">{s.l}</dt>
                <dd className="text-3xl font-bold tracking-tight text-gradient">{s.v}</dd>
                <p className="mt-1 text-sm text-muted" aria-hidden="true">{s.l}</p>
              </div>
            ))}
          </dl>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="mx-auto max-w-6xl px-5 py-24">
          <div data-reveal><Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">Three steps, right inside your chat</h2>
          </div>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.n} data-reveal style={{ ["--d" as string]: `${i * 110}ms` }} className="card relative rounded-2xl p-6">
                <span className="font-mono text-sm text-glow">{s.n}</span>
                <h3 className="mt-3 text-xl font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* WHAT IT CHECKS */}
        <section id="checks" className="relative border-y border-white/[0.07] bg-white/[0.015] py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div data-reveal><Eyebrow>What it checks</Eyebrow>
              <h2 className="mt-3 max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">Documented red flags for the gadgets that keep showing up in advisories</h2>
              <p className="mt-4 max-w-2xl text-lg text-muted">Every finding comes with an explanation, a mitigation and references. The full list is open source and easy to extend.</p>
            </div>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.categories.map((c, i) => (
                <li key={c.id} data-reveal style={{ ["--d" as string]: `${(i % 3) * 90}ms` }} className="card rounded-2xl p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[0.98rem] font-semibold leading-snug">{c.label}</h3>
                    <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-xs text-muted" title="Starting risk score for the category">base {c.baseScore}</span>
                  </div>
                  <ul className="mt-4 space-y-2">
                    {c.issues.slice(0, 3).map((is) => (
                      <li key={is.title} className="flex gap-2.5 text-sm leading-snug text-muted">
                        <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: SEV_DOT[is.severity], boxShadow: `0 0 8px ${SEV_DOT[is.severity]}` }} aria-hidden="true" />
                        <span><span className="sr-only">{is.severity}: </span>{is.title}</span>
                      </li>
                    ))}
                  </ul>
                  {c.issues.length > 3 && <p className="mt-3 text-xs text-muted/80">+ {c.issues.length - 3} more checks</p>}
                </li>
              ))}
            </ul>
            <div data-reveal className="mt-10">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-mint">Plus signals found in the listing text</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {data.signals.map((s) => (
                  <li key={s.id} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-muted">{s.title}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* WORKS WITH */}
        <section aria-labelledby="works-with" className="mx-auto max-w-6xl px-5 py-24">
          <div data-reveal className="text-center">
            <Eyebrow>Works with any shop</Eyebrow>
            <h2 id="works-with" className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">Paste a link from the marketplaces you already use</h2>
          </div>
          <ul data-reveal className="mt-10 flex flex-wrap justify-center gap-3">
            {STORES.map((s) => (
              <li key={s} className="glass rounded-full px-5 py-2.5 text-[0.95rem] font-medium">{s}</li>
            ))}
            <li className="rounded-full border border-dashed border-white/20 px-5 py-2.5 text-[0.95rem] text-muted">any other shop</li>
          </ul>
          <p data-reveal className="mx-auto mt-6 max-w-2xl text-center text-xs leading-relaxed text-muted">
            Independent project. Not affiliated with, endorsed by or sponsored by any of these stores. Store names are trademarks of their owners and appear only to say which product pages the tool can read. Some shops block automated requests; pasting the title and specs always works.
          </p>
        </section>

        {/* INSTALL */}
        <section id="install" className="relative border-y border-white/[0.07] bg-white/[0.015] py-24">
          <div className="mx-auto max-w-6xl px-5">
            <div data-reveal><Eyebrow>Use it everywhere</Eyebrow>
              <h2 className="mt-3 max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">Add it to the AI you already use</h2>
              <p className="mt-4 max-w-2xl text-lg text-muted">Claude, ChatGPT, Cursor, VS Code with Copilot, Gemini CLI, Codex, Windsurf, Zed and more. One click or one line.</p>
            </div>
            <InstallTabs links={links} />
          </div>
        </section>

        {/* TRY IT */}
        <section id="try" className="mx-auto max-w-4xl px-5 py-24">
          <div data-reveal className="text-center">
            <Eyebrow>Try it live</Eyebrow>
            <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">Score a listing right here</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted">This calls the same public server your AI uses.</p>
          </div>
          <div data-reveal className="mt-10"><TryIt /></div>
        </section>

        {/* OPEN SOURCE */}
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <div data-reveal className="relative overflow-hidden rounded-3xl border border-glow/25 bg-gradient-to-br from-brand/35 via-brand/10 to-transparent p-8 sm:p-12">
            <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-glow/20 blur-3xl" aria-hidden="true" />
            <Eyebrow>Open source and private by design</Eyebrow>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">MIT licensed. Read-only. Nothing about you is stored.</h2>
            <ul className="mt-6 grid max-w-3xl gap-3 text-muted sm:grid-cols-2">
              <li>All six tools are read-only. The server only fetches public product pages, with an SSRF guard that refuses private networks.</li>
              <li>No accounts and no analytics on this site. The hosted server keeps no per-user data.</li>
              <li>Scores are heuristic estimates from public listing text and public CVE data, not lab tests.</li>
              <li>Self-host with Docker or run it locally over stdio if you prefer.</li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={REPO} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-white px-5 py-3 font-semibold text-[#052e22] transition hover:bg-mint">Star it on GitHub</a>
              <a href={`${REPO}/blob/main/docs/INSTALL.md`} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/20 px-5 py-3 font-semibold transition hover:border-glow/60">Install docs</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] bg-black/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-semibold">Gadget Security Check</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">An independent open-source project by MosheHM on GitHub. Not affiliated with any store or brand mentioned on this page.</p>
          </div>
          <nav aria-label="Project">
            <p className="text-sm font-semibold">Project</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a className="hover:text-text" href={REPO} target="_blank" rel="noopener noreferrer">GitHub</a></li>
              <li><a className="hover:text-text" href={`${REPO}/blob/main/docs/INSTALL.md`} target="_blank" rel="noopener noreferrer">Install guide</a></li>
              <li><a className="hover:text-text" href="https://gadget-security-check.vercel.app/openapi.json" target="_blank" rel="noopener noreferrer">OpenAPI</a></li>
              <li><a className="hover:text-text" href="https://glama.ai/mcp/servers/MosheHM/gadget-security-check" target="_blank" rel="noopener noreferrer">Glama listing</a></li>
            </ul>
          </nav>
          <nav aria-label="Legal and support">
            <p className="text-sm font-semibold">Legal and support</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li><a className="hover:text-text" href={`${REPO}/blob/main/PRIVACY.md`} target="_blank" rel="noopener noreferrer">Privacy</a></li>
              <li><a className="hover:text-text" href={`${REPO}/blob/main/TERMS.md`} target="_blank" rel="noopener noreferrer">Terms</a></li>
              <li><a className="hover:text-text" href={`${REPO}/blob/main/SECURITY.md`} target="_blank" rel="noopener noreferrer">Report a vulnerability</a></li>
              <li><a className="hover:text-text" href={`${REPO}/issues`} target="_blank" rel="noopener noreferrer">Support and issues</a></li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-white/[0.06] px-5 py-5 text-center text-xs text-muted">
          MCP endpoint: <code className="font-mono text-text">{MCP_URL}</code> · MIT License · Demo video made with Remotion
        </div>
      </footer>
    </>
  );
}
