import { AbsoluteFill } from "remotion";
import { Gauge } from "./ScanDemo";
import { C, MONO, SANS } from "./theme";

export const OgImage = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(60% 80% at 90% 0%, rgba(4,120,87,0.5), transparent 70%), radial-gradient(50% 60% at 0% 100%, rgba(52,211,153,0.18), transparent 70%), ${C.bg}`,
      fontFamily: SANS,
      color: C.fg,
      flexDirection: "row",
      alignItems: "center",
      padding: "0 80px",
      gap: 40,
    }}
  >
    <div style={{ flex: 1 }}>
      <div style={{ fontFamily: MONO, color: C.emerald, fontSize: 26, letterSpacing: 0.4 }}>gadget-security-check</div>
      <div style={{ marginTop: 18, fontSize: 76, lineHeight: 1.02, fontWeight: 700, letterSpacing: -2.4 }}>Is that $15 gadget safe to plug in?</div>
      <div style={{ marginTop: 24, fontSize: 30, color: "#cbd5e1", lineHeight: 1.3 }}>A free MCP server that gives your AI a 0–100 risk score and live CVEs.</div>
    </div>
    <Gauge value={74} size={340} />
  </AbsoluteFill>
);
