import { Easing } from "remotion";

export const W = 1080;
export const H = 1080;
export const FPS = 30;
export const DURATION = 420; // 14 s loop
export const POSTER_FRAME = 385;

// Palette: the dark theme of the real score card, plus the site's emerald brand.
export const C = {
  bg: "#050d0a",
  card: "#1f2937",
  cardSoft: "#111827",
  border: "#374151",
  fg: "#f3f4f6",
  muted: "#9ca3af",
  brand: "#047857",
  emerald: "#34d399",
  crit: "#b91c1c",
  high: "#ea580c",
  med: "#d97706",
  low: "#2563eb",
  ok: "#059669",
  // brighter band colours for glows and numerals on a dark background
  bandLow: "#34d399",
  bandMed: "#fbbf24",
  bandHigh: "#ef4444",
} as const;

export const SEV_COLOR = { critical: C.crit, high: C.high, medium: C.med, low: C.low } as const;

// Real fonts come from the site (next/font sets these variables); the render entry loads Geist itself.
export const SANS = 'var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui, sans-serif';
export const MONO = 'var(--font-geist-mono, "Geist Mono"), ui-monospace, SFMono-Regular, Menlo, monospace';

export const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);
