import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, interpolate, interpolateColors, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { DEMO } from "./demo-data";
import { C, CLAMP, DURATION, EASE_IN_OUT, EASE_OUT, MONO, SANS, SEV_COLOR } from "./theme";

// ---------- timeline (frames @ 30 fps) ----------
const T = {
  listingIn: 6,
  moveStart: 92,
  moveEnd: 128,
  scanStart: 122,
  scanEnd: 236,
  signal: [136, 168, 200, 232],
  cve: [236, 262, 288],
  liveStart: 262,
  gaugeStart: 306,
  gaugeEnd: 366,
  verdict: 350,
  fadeOut: 404,
};

const SIGNAL_Y = (i: number) => 128 + i * 124;
const SIGNAL_X = 566;
const SIGNAL_W = 474;
const SIGNAL_H = 114;

function usePop(start: number, config = { damping: 13, stiffness: 150, mass: 0.8 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - start, fps, config });
}

const Backdrop = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, DURATION], [0, 60], CLAMP);
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(60% 45% at 85% 0%, rgba(4,120,87,0.42), transparent 70%), radial-gradient(55% 40% at 0% 100%, rgba(52,211,153,0.16), transparent 70%)",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          backgroundPosition: `${-drift}px ${-drift}px`,
          maskImage: "radial-gradient(75% 75% at 50% 45%, #000 30%, transparent 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

const Shield = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.5 4.5 5.5v5.7c0 4.6 3.1 8.7 7.5 10.3 4.4-1.6 7.5-5.7 7.5-10.3V5.5L12 2.5Z" fill={C.brand} />
    <path d="m8.6 12.2 2.5 2.5 4.4-5" stroke="#ecfdf5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Header = () => {
  const frame = useCurrentFrame();
  const status =
    frame < T.moveStart ? "Fetching listing…" : frame < T.scanEnd ? "Scanning listing…" : frame < T.gaugeStart ? "Checking live CVEs…" : "Scan complete";
  const done = frame >= T.gaugeEnd;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 36, height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: SANS }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Shield />
        <span style={{ color: C.fg, fontSize: 28, fontWeight: 650, letterSpacing: -0.4 }}>Gadget Security Check</span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 18px",
          borderRadius: 999,
          border: `1px solid ${done ? "rgba(239,68,68,0.5)" : "rgba(52,211,153,0.45)"}`,
          background: done ? "rgba(239,68,68,0.12)" : "rgba(4,120,87,0.2)",
          color: done ? "#fecaca" : "#a7f3d0",
          fontFamily: MONO,
          fontSize: 20,
        }}
      >
        <span style={{ width: 10, height: 10, borderRadius: 99, background: done ? C.bandHigh : C.emerald, opacity: done ? 1 : 0.5 + 0.5 * Math.sin(frame / 4) }} />
        {status}
      </div>
    </div>
  );
};

// ---------- the listing ----------
const LISTING = { x: 40, y: 128, w: 490, h: 520 };

const Highlight = ({ from, children }: { from: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [from, from + 10], [0, 1], CLAMP);
  return (
    <span style={{ background: `rgba(251,191,36,${0.34 * a})`, boxShadow: `inset 0 -3px 0 rgba(251,191,36,${a})`, borderRadius: 3, color: "#0f172a" }}>{children}</span>
  );
};

const Dongle = () => (
  <svg viewBox="0 0 220 150" width="250" height="170" aria-hidden="true">
    <defs>
      <linearGradient id="d" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3b4252" />
        <stop offset="1" stopColor="#12151c" />
      </linearGradient>
    </defs>
    <rect x="30" y="30" width="150" height="90" rx="22" fill="url(#d)" stroke="#5b6475" strokeWidth="2" />
    <rect x="180" y="62" width="26" height="26" rx="5" fill="#9aa3b2" />
    <circle cx="62" cy="75" r="9" fill="#34d399" />
    <rect x="86" y="62" width="64" height="8" rx="4" fill="#6b7385" />
    <rect x="86" y="80" width="42" height="8" rx="4" fill="#4a5163" />
  </svg>
);

const Listing = () => {
  const frame = useCurrentFrame();
  const enter = usePop(T.listingIn, { damping: 16, stiffness: 110, mass: 0.9 });
  const move = interpolate(frame, [T.moveStart, T.moveEnd], [0, 1], { ...CLAMP, easing: EASE_IN_OUT });
  // Stage A: large and centred. Stage B: docked on the left.
  const scale = interpolate(move, [0, 1], [1.5, 1]);
  const tx = interpolate(move, [0, 1], [180 - LISTING.x, 0]);
  const ty = interpolate(move, [0, 1], [150 - LISTING.y, 0]) + (1 - enter) * 70;
  const opacity = interpolate(enter, [0, 1], [0, 1]);
  const scanning = frame > T.scanStart + 10;
  return (
    <div
      style={{
        position: "absolute",
        left: LISTING.x,
        top: LISTING.y,
        width: LISTING.w,
        height: LISTING.h,
        transformOrigin: "0 0",
        scale: String(scale),
        translate: `${tx}px ${ty}px`,
        opacity,
        borderRadius: 22,
        overflow: "hidden",
        background: "#f8fafc",
        border: "1px solid rgba(255,255,255,0.16)",
        boxShadow: `0 30px 80px rgba(0,0,0,0.55), 0 0 ${scanning ? 60 : 0}px rgba(52,211,153,0.25)`,
        fontFamily: SANS,
      }}
    >
      <div style={{ height: 50, background: "#e5e7eb", display: "flex", alignItems: "center", gap: 8, padding: "0 16px" }}>
        {["#f87171", "#fbbf24", "#34d399"].map((c) => (
          <span key={c} style={{ width: 12, height: 12, borderRadius: 99, background: c }} />
        ))}
        <div style={{ marginLeft: 12, flex: 1, height: 30, borderRadius: 99, background: "#f8fafc", display: "flex", alignItems: "center", padding: "0 14px", fontFamily: MONO, fontSize: 15, color: "#475569" }}>
          {DEMO.listing.url}
        </div>
      </div>
      <div style={{ height: 190, background: "linear-gradient(135deg,#e2e8f0,#cbd5e1)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
        <Dongle />
        <span style={{ position: "absolute", left: 16, top: 14, background: "#b91c1c", color: "#fff", fontWeight: 700, fontSize: 15, padding: "3px 10px", borderRadius: 6 }}>Sample listing</span>
      </div>
      <div style={{ padding: "18px 22px", color: "#0f172a" }}>
        <div style={{ fontSize: 21, lineHeight: 1.32, fontWeight: 600 }}>
          Wireless CarPlay Android Auto adapter, plug and play, 5.8GHz WiFi + <Highlight from={T.scanStart + 40}>Bluetooth</Highlight>,{" "}
          <Highlight from={T.scanStart + 24}>online firmware upgrade via app</Highlight>
        </div>
        <div style={{ marginTop: 14, display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontSize: 34, fontWeight: 800, color: "#ea580c" }}>{DEMO.listing.price}</span>
          <span style={{ fontSize: 17, color: "#64748b" }}>No brand · ships from overseas</span>
        </div>
        <div style={{ marginTop: 14, height: 44, borderRadius: 12, background: "#0f172a", color: "#fff", fontWeight: 700, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>
          Add to cart
        </div>
      </div>
    </div>
  );
};

const Scanner = () => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [T.scanStart, T.scanEnd], [0, 1], CLAMP);
  if (t <= 0 || t >= 1) return null;
  // two sweeps: down, then up
  const sweep = t < 0.5 ? t * 2 : 1 - (t - 0.5) * 2;
  const y = LISTING.y + 50 + sweep * (LISTING.h - 50);
  const brackets = interpolate(frame, [T.scanStart, T.scanStart + 12, T.scanEnd - 12, T.scanEnd], [0, 1, 1, 0], CLAMP);
  const corner: CSSProperties = { position: "absolute", width: 44, height: 44, borderColor: C.emerald, borderStyle: "solid", opacity: brackets };
  return (
    <>
      <div style={{ ...corner, left: LISTING.x - 12, top: LISTING.y - 12, borderWidth: "5px 0 0 5px", borderTopLeftRadius: 16 }} />
      <div style={{ ...corner, left: LISTING.x + LISTING.w - 32, top: LISTING.y - 12, borderWidth: "5px 5px 0 0", borderTopRightRadius: 16 }} />
      <div style={{ ...corner, left: LISTING.x - 12, top: LISTING.y + LISTING.h - 32, borderWidth: "0 0 5px 5px", borderBottomLeftRadius: 16 }} />
      <div style={{ ...corner, left: LISTING.x + LISTING.w - 32, top: LISTING.y + LISTING.h - 32, borderWidth: "0 5px 5px 0", borderBottomRightRadius: 16 }} />
      <div
        style={{
          position: "absolute",
          left: LISTING.x,
          top: y - 2,
          width: LISTING.w,
          height: 4,
          borderRadius: 4,
          background: `linear-gradient(90deg, transparent, ${C.emerald}, transparent)`,
          boxShadow: `0 0 28px 8px rgba(52,211,153,0.55)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: LISTING.x,
          top: y - (sweep === 0 ? 0 : t < 0.5 ? 110 : 0),
          width: LISTING.w,
          height: 110,
          background: t < 0.5 ? "linear-gradient(to top, rgba(52,211,153,0.2), transparent)" : "linear-gradient(to bottom, rgba(52,211,153,0.2), transparent)",
          opacity: 0.8,
        }}
      />
    </>
  );
};

// ---------- risk signals ----------
const Badge = ({ sev }: { sev: keyof typeof SEV_COLOR }) => (
  <span style={{ background: SEV_COLOR[sev], color: "#fff", fontFamily: SANS, fontSize: 15, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", padding: "3px 10px", borderRadius: 6 }}>{sev}</span>
);

const SignalCard = ({ i }: { i: number }) => {
  const s = DEMO.signals[i];
  const p = usePop(T.signal[i]);
  const flash = interpolate(useCurrentFrame(), [T.signal[i], T.signal[i] + 14], [1, 0], CLAMP);
  const color = SEV_COLOR[s.severity];
  return (
    <div
      style={{
        position: "absolute",
        left: SIGNAL_X,
        top: SIGNAL_Y(i),
        width: SIGNAL_W,
        height: SIGNAL_H,
        opacity: interpolate(p, [0, 0.4], [0, 1], CLAMP),
        translate: `${(1 - p) * 70}px 0px`,
        scale: String(interpolate(p, [0, 1], [0.92, 1])),
        transformOrigin: "100% 50%",
        borderRadius: 14,
        background: C.card,
        border: `1px solid ${C.border}`,
        borderLeft: `6px solid ${color}`,
        boxShadow: `0 14px 40px rgba(0,0,0,0.4), 0 0 ${40 * flash}px ${color}`,
        padding: "12px 16px 10px 18px",
        boxSizing: "border-box",
        fontFamily: SANS,
      }}
    >
      <Badge sev={s.severity} />
      <div style={{ marginTop: 8, color: C.fg, fontSize: 23, fontWeight: 560, lineHeight: 1.2, maxWidth: 440 }}>{s.title}</div>
    </div>
  );
};

const CveTag = ({ i }: { i: number }) => {
  const frame = useCurrentFrame();
  const s = DEMO.signals[i];
  const start = T.cve[i] ?? 100000;
  const prog = interpolate(frame, [start, start + 24], [0, 1], { ...CLAMP, easing: EASE_OUT });
  const landed = frame >= start + 24;
  const burst = interpolate(frame, [start + 24, start + 38], [1, 0], CLAMP);
  if (!s.cve || frame < start) return null;
  const BOX = 330;
  const tx = SIGNAL_X + SIGNAL_W - BOX - 12; // right-aligned inside the card, on the badge row
  const ty = SIGNAL_Y(i) + 9;
  const fromX = 1180;
  const fromY = -80 + i * 30;
  const arc = Math.sin(prog * Math.PI) * -140;
  const x = fromX + (tx - fromX) * prog;
  const y = fromY + (ty - fromY) * prog + arc;
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        translate: `${x}px ${y}px`,
        rotate: `${(1 - prog) * 18}deg`,
        scale: String(interpolate(prog, [0, 1], [1.25, 1])),
        opacity: interpolate(prog, [0, 0.15], [0, 1], CLAMP),
        width: BOX,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "4px 12px",
          borderRadius: 9,
          background: "#0b1210",
          border: `1.5px solid ${landed ? "rgba(52,211,153,0.9)" : "rgba(52,211,153,0.5)"}`,
          boxShadow: `0 0 ${20 + 40 * burst}px rgba(52,211,153,${0.3 + 0.45 * burst})`,
          fontFamily: MONO,
          fontSize: 19,
          fontWeight: 600,
          color: "#a7f3d0",
          whiteSpace: "nowrap",
        }}
      >
        {s.cve}
        <span style={{ fontFamily: SANS, fontWeight: 500, fontSize: 14, color: C.muted }}>{s.cveNote}</span>
      </div>
    </div>
  );
};

const LiveLine = () => {
  const frame = useCurrentFrame();
  const a = interpolate(frame, [T.liveStart, T.liveStart + 14], [0, 1], CLAMP);
  return (
    <div style={{ position: "absolute", left: SIGNAL_X, top: SIGNAL_Y(3) + SIGNAL_H + 22, width: SIGNAL_W + 10, opacity: a, fontFamily: MONO, fontSize: 15.5, whiteSpace: "nowrap", color: C.muted, display: "flex", alignItems: "center", gap: 10 }}>
      <span style={{ color: C.emerald }}>●</span> live CVE check ok · NVD · CIRCL · GitHub · KEV
    </div>
  );
};

// ---------- gauge + verdict ----------
export const Gauge = ({ value, size = 330, showText = true }: { value: number; size?: number; showText?: boolean }) => {
  const r = 42;
  const c = 2 * Math.PI * r;
  const color = interpolateColors(value, [0, 34, 36, 64, 66, 100], [C.bandLow, C.bandLow, C.bandMed, C.bandMed, C.bandHigh, C.bandHigh]);
  return (
    <svg width={size} height={size} viewBox="0 0 110 110" role="img" aria-label={`risk ${Math.round(value)} of 100`} style={{ overflow: "visible", filter: `drop-shadow(0 0 ${size / 14}px ${color})` }}>
      <circle cx="55" cy="55" r={r} fill="none" stroke={C.border} strokeWidth="10" />
      <circle cx="55" cy="55" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 55 55)" />
      {showText && (
        <>
          <text x="55" y="61" textAnchor="middle" fontSize="30" fontWeight="700" fill="#fff" fontFamily={SANS}>
            {Math.round(value)}
          </text>
          <text x="55" y="77" textAnchor="middle" fontSize="8.5" fill="#9ca3af" fontFamily={SANS}>
            / 100 risk
          </text>
        </>
      )}
    </svg>
  );
};

const Result = () => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [T.gaugeStart - 14, T.gaugeStart], [0, 1], CLAMP);
  const value = interpolate(frame, [T.gaugeStart, T.gaugeEnd], [0, DEMO.score], { ...CLAMP, easing: EASE_OUT });
  const v = usePop(T.verdict, { damping: 11, stiffness: 160, mass: 0.8 });
  const textA = interpolate(frame, [T.verdict + 8, T.verdict + 24], [0, 1], CLAMP);
  const gaugePulse = interpolate(frame, [T.gaugeEnd - 6, T.gaugeEnd + 4, T.gaugeEnd + 16], [1, 1.05, 1], CLAMP);
  return (
    <>
      <div style={{ position: "absolute", left: 60, top: 706, opacity: appear, scale: String(gaugePulse), transformOrigin: "50% 50%" }}>
        <Gauge value={value} />
      </div>
      <div style={{ position: "absolute", left: 440, top: 744, width: 600, fontFamily: SANS }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: v, scale: String(interpolate(v, [0, 1], [0.6, 1])), transformOrigin: "0 50%" }}>
          <span style={{ background: C.crit, color: "#fff", fontWeight: 800, fontSize: 38, letterSpacing: 1.2, padding: "8px 24px", borderRadius: 999, boxShadow: "0 0 50px rgba(239,68,68,0.55)" }}>HIGH RISK</span>
          <span style={{ color: C.muted, fontSize: 22 }}>confidence: {DEMO.confidence}</span>
        </div>
        <div style={{ marginTop: 22, opacity: textA, translate: `0px ${(1 - textA) * 16}px`, color: C.fg, fontSize: 27, lineHeight: 1.3, fontWeight: 560 }}>
          Don&apos;t plug it in blind.
        </div>
        <div style={{ marginTop: 10, opacity: textA, color: "#d1d5db", fontSize: 21, lineHeight: 1.35 }}>
          🛡️ {DEMO.mitigation}
        </div>
      </div>
    </>
  );
};

export const ScanDemo = () => {
  const frame = useCurrentFrame();
  const master =
    interpolate(frame, [0, 14], [0, 1], CLAMP) * interpolate(frame, [T.fadeOut, DURATION - 1], [1, 0], CLAMP);
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <Backdrop />
      <AbsoluteFill style={{ opacity: master }}>
        <Header />
        <Listing />
        <Scanner />
        {DEMO.signals.map((_, i) => (
          <SignalCard key={i} i={i} />
        ))}
        <LiveLine />
        {DEMO.signals.map((_, i) => (
          <CveTag key={i} i={i} />
        ))}
        <Result />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
