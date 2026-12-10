"use client";

import { useRef, useState } from "react";
import { API_BASE } from "@/lib/install";

interface Issue { id: string; severity: "critical" | "high" | "medium" | "low" | "info"; title: string }
interface Result {
  score: number;
  band: "low" | "medium" | "high";
  confidence: string;
  category?: { label?: string };
  issues: Issue[];
  cves?: string[];
  disclaimer?: string;
}

const PRESETS = [
  { label: "CarPlay adapter", text: "Wireless CarPlay Android Auto adapter, plug and play, 5.8GHz WiFi + Bluetooth, online firmware upgrade via app" },
  { label: "WiFi camera", text: "1080P WiFi IP camera, P2P cloud, YooSee app, night vision baby monitor" },
  { label: "Smart plug", text: "Mini smart WiFi plug socket with power monitoring, works with Tuya Smart Life app" },
];

const BAND = {
  high: { color: "#ef4444", label: "HIGH RISK" },
  medium: { color: "#fbbf24", label: "MEDIUM RISK" },
  low: { color: "#34d399", label: "LOW RISK" },
} as const;
const SEV: Record<Issue["severity"], string> = { critical: "#b91c1c", high: "#ea580c", medium: "#d97706", low: "#2563eb", info: "#059669" };

function Dial({ score, color }: { score: number; color: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <svg width="132" height="132" viewBox="0 0 110 110" role="img" aria-label={`Risk ${score} out of 100`} style={{ filter: `drop-shadow(0 0 10px ${color})` }}>
      <circle cx="55" cy="55" r={r} fill="none" stroke="#374151" strokeWidth="10" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} transform="rotate(-90 55 55)" />
      <text x="55" y="61" textAnchor="middle" fontSize="30" fontWeight="700" fill="#fff">{score}</text>
      <text x="55" y="77" textAnchor="middle" fontSize="8.5" fill="#9ca3af">/ 100 risk</text>
    </svg>
  );
}

export function TryIt() {
  const [input, setInput] = useState(PRESETS[0].text);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const abort = useRef<AbortController | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (text.length < 4) return setError("Paste a product link or a listing title first.");
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    const timer = setTimeout(() => ctl.abort(), 60_000);
    setBusy(true);
    setError(null);
    try {
      const isUrl = /^https?:\/\/\S+$/i.test(text);
      const res = await fetch(`${API_BASE}/v1/score_product`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(isUrl ? { url: text } : { title: text, fetch: false }),
        signal: ctl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) throw new Error("The free server is rate-limited. Try again in a minute.");
      if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : `The server answered ${res.status}.`);
      setResult(data as Result);
    } catch (err) {
      setResult(null);
      setError(err instanceof DOMException && err.name === "AbortError" ? "That took too long. Try pasting the title instead of a link." : err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }

  const band = result ? BAND[result.band] : null;
  return (
    <div className="glass rounded-3xl p-5 sm:p-8">
      <form onSubmit={run}>
        <label htmlFor="try-input" className="text-sm font-semibold">Product link or listing title</label>
        <textarea
          id="try-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={3}
          maxLength={2000}
          className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-black/30 p-3.5 text-[0.95rem] leading-relaxed text-text placeholder:text-muted/70 focus:border-glow/60"
          placeholder="https://… or e.g. “1080P WiFi IP camera, P2P, YooSee app”"
        />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">Try:</span>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => setInput(p.text)} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-muted transition hover:border-glow/50 hover:text-text">
              {p.label}
            </button>
          ))}
          <button
            type="submit"
            disabled={busy}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_30px_-6px_rgba(52,211,153,0.6)] transition hover:bg-brand-hover disabled:opacity-60"
          >
            {busy ? "Scanning…" : "Score it"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {error && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-sm text-red-100">{error}</p>}
        {result && band && (
          <div className="rounded-2xl border border-white/10 bg-black/25 p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-5">
              <Dial score={result.score} color={band.color} />
              <div>
                <span className="inline-block rounded-full px-3.5 py-1 text-sm font-extrabold tracking-wide text-white" style={{ background: result.band === "high" ? "#b91c1c" : result.band === "medium" ? "#b45309" : "#047857" }}>
                  {band.label}
                </span>
                <p className="mt-2 text-sm text-muted">
                  {result.category?.label ? `${result.category.label} · ` : ""}confidence: {result.confidence}
                </p>
              </div>
            </div>
            <ul className="mt-5 grid gap-2">
              {result.issues.slice(0, 5).map((i) => (
                <li key={i.id} className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3 text-sm" style={{ borderLeft: `4px solid ${SEV[i.severity]}` }}>
                  <span className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[0.65rem] font-bold uppercase text-white" style={{ background: SEV[i.severity] }}>{i.severity}</span>
                  <span>{i.title}</span>
                </li>
              ))}
            </ul>
            {result.issues.length > 5 && <p className="mt-2 text-xs text-muted">+ {result.issues.length - 5} more findings in the full report.</p>}
            {result.cves && result.cves.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {result.cves.slice(0, 8).map((c) => (
                  <a key={c} href={`https://nvd.nist.gov/vuln/detail/${c}`} target="_blank" rel="noopener noreferrer" className="rounded-md border border-glow/40 bg-black/40 px-2 py-1 font-mono text-xs text-mint hover:border-glow">
                    {c}
                  </a>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-muted">A heuristic estimate from public listing text and public CVE data, not a lab test.</p>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">
        This sends what you type to the public server at gadget-security-check.vercel.app. No account, no cookies. Rate-limited.
      </p>
    </div>
  );
}
