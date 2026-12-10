"use client";

import { useId, useState } from "react";
import { SNIPPETS, type OneClick } from "@/lib/install";
import { CopyButton } from "./CopyButton";

export function InstallTabs({ links }: { links: OneClick[] }) {
  const [active, setActive] = useState(SNIPPETS[0].id);
  const base = useId();
  const current = SNIPPETS.find((s) => s.id === active) ?? SNIPPETS[0];

  function onKey(e: React.KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? i + 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? i - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const idx = (next + SNIPPETS.length) % SNIPPETS.length;
    setActive(SNIPPETS[idx].id);
    document.getElementById(`${base}-tab-${SNIPPETS[idx].id}`)?.focus();
  }

  return (
    <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div data-reveal>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-mint">One click</h3>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
          {links.map((l) => (
            <li key={l.id}>
              <a
                href={l.href}
                className="card group flex h-full flex-col rounded-xl p-4"
                {...(l.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <span className="flex items-center justify-between text-[0.95rem] font-semibold">
                  {l.label}
                  <span aria-hidden="true" className="text-glow transition group-hover:translate-x-0.5">↗</span>
                </span>
                <span className="mt-1 text-xs text-muted">{l.note}</span>
                <span className="sr-only"> Install in {l.label}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          Free hosted server, no account, no API key. <span className="text-text">https://gadget-security-check.vercel.app/mcp</span>
        </p>
      </div>

      <div data-reveal style={{ ["--d" as string]: "120ms" }} className="min-w-0">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-mint">Or copy a snippet</h3>
        <div role="tablist" aria-label="Choose your client" className="scrollbar-thin mt-4 flex gap-2 overflow-x-auto pb-2">
          {SNIPPETS.map((s, i) => {
            const on = s.id === active;
            return (
              <button
                key={s.id}
                id={`${base}-tab-${s.id}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls={`${base}-panel`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(s.id)}
                onKeyDown={(e) => onKey(e, i)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                  on ? "border-glow/60 bg-brand/30 text-white" : "border-white/10 bg-white/[0.03] text-muted hover:text-text"
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
        <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${current.id}`} className="glass mt-3 overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
            <span className="truncate font-mono text-xs text-muted">{current.where}</span>
            <CopyButton text={current.code} />
          </div>
          <pre className="p-4 font-mono text-[0.8rem] leading-relaxed text-[#d7efe6] whitespace-pre-wrap [overflow-wrap:anywhere]">
            <code>{current.code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
