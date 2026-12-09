/**
 * Score-card UI.
 *
 * Two delivery paths, following the MCP-UI docs (mcpui.dev, "Legacy MCP-UI Adapter"):
 *  1. MCP Apps (SEP-1865, ext-apps spec 2026-01-26): a static template registered as
 *     resource ui://gadget-security/score-card (mimeType text/html;profile=mcp-app),
 *     linked from the tool's _meta.ui.resourceUri. The template uses the official
 *     @modelcontextprotocol/ext-apps `App` class (inlined, no CDN → no CSP needed)
 *     and renders `structuredContent` received via ui/notifications/tool-result.
 *  2. Legacy MCP-UI hosts: an embedded UIResource (createUIResource from
 *     @mcp-ui/server) in the tool result content with the data baked in. Buttons
 *     use the MCP-UI postMessage actions ({type:'prompt'|'link'}).
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { ScoreResult } from "./scoring.js";

const require = createRequire(import.meta.url);

let cachedBundle: string | undefined;
/** Load the ext-apps browser bundle and expose its exports on window.McpExtApps. */
function extAppsBundle(): string {
  if (cachedBundle) return cachedBundle;
  const path = require.resolve("@modelcontextprotocol/ext-apps/app-with-deps");
  let src = readFileSync(path, "utf8");
  const idx = src.lastIndexOf("export{");
  if (idx < 0) throw new Error("Unexpected ext-apps bundle format");
  const end = src.indexOf("}", idx);
  const mapping = src
    .slice(idx + 7, end)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [local, exported] = s.split(/\s+as\s+/);
      return `${JSON.stringify(exported ?? local)}:${local}`;
    })
    .join(",");
  src = src.slice(0, idx) + `window.McpExtApps={${mapping}};` + src.slice(end + 2);
  cachedBundle = src.replace(/<\/script/gi, "<\\/script");
  return cachedBundle;
}

const CSS = `
:root{--bg:var(--color-background-primary,#fff);--fg:var(--color-text-primary,#111827);--muted:var(--color-text-secondary,#6b7280);--card:var(--color-background-secondary,#f9fafb);--border:var(--color-border-primary,#e5e7eb);
--crit:#b91c1c;--high:#ea580c;--med:#d97706;--low:#2563eb;--info:#059669;font-family:var(--font-sans,system-ui,-apple-system,Segoe UI,Roboto,sans-serif)}
@media (prefers-color-scheme:dark){:root{--bg:var(--color-background-primary,#111827);--fg:var(--color-text-primary,#f3f4f6);--muted:var(--color-text-secondary,#9ca3af);--card:var(--color-background-secondary,#1f2937);--border:var(--color-border-primary,#374151)}}
[data-theme=dark]{--bg:var(--color-background-primary,#111827);--fg:var(--color-text-primary,#f3f4f6);--muted:var(--color-text-secondary,#9ca3af);--card:var(--color-background-secondary,#1f2937);--border:var(--color-border-primary,#374151)}
[data-theme=light]{--bg:var(--color-background-primary,#fff);--fg:var(--color-text-primary,#111827);--muted:var(--color-text-secondary,#6b7280);--card:var(--color-background-secondary,#f9fafb);--border:var(--color-border-primary,#e5e7eb)}
body{margin:0;background:var(--bg);color:var(--fg);font-size:14px}
.wrap{padding:16px;max-width:760px}
.head{display:flex;gap:16px;align-items:center}
.dial{flex:none}
.band{display:inline-block;padding:2px 10px;border-radius:999px;color:#fff;font-weight:700;font-size:12px;letter-spacing:.04em}
.title{font-weight:600;font-size:15px;margin:4px 0}
.muted{color:var(--muted);font-size:12px}
.basis{margin:12px 0;padding:8px 10px;border-radius:8px;background:var(--card);border:1px solid var(--border);font-size:12px}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.filters button,.actions button{border:1px solid var(--border);background:var(--card);color:var(--fg);border-radius:999px;padding:4px 10px;font-size:12px;cursor:pointer}
.filters button.on{outline:2px solid var(--fg)}
.issue{border:1px solid var(--border);border-left:5px solid var(--sev);border-radius:8px;margin:8px 0;background:var(--card)}
.issue summary{cursor:pointer;padding:8px 10px;list-style:none;display:flex;gap:8px;align-items:center}
.issue summary::-webkit-details-marker{display:none}
.sev{font-size:10px;font-weight:700;text-transform:uppercase;color:#fff;background:var(--sev);border-radius:4px;padding:1px 6px;flex:none}
.body{padding:0 12px 10px 12px;font-size:13px;line-height:1.45}
.mit{margin-top:6px;padding:6px 8px;border-radius:6px;background:var(--bg)}
a{color:inherit}
.refs a{display:block;font-size:12px;color:var(--muted);text-decoration:underline;cursor:pointer;margin-top:3px}
.chips span{display:inline-block;margin:2px;padding:2px 8px;border-radius:6px;background:var(--card);border:1px solid var(--border);font-family:ui-monospace,monospace;font-size:11px}
.pos{color:var(--info)}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
h3{font-size:13px;margin:16px 0 4px}
`;

/** Shared renderer (runs in the iframe). `act` = { link(url), ask(text) }. */
const RENDER_JS = `
const SEV={critical:'var(--crit)',high:'var(--high)',medium:'var(--med)',low:'var(--low)',info:'var(--info)'};
const BANDC={high:'#b91c1c',medium:'#d97706',low:'#059669'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function dial(score,band){const r=42,c=2*Math.PI*r,off=c*(1-score/100);
 return '<svg class="dial" width="110" height="110" viewBox="0 0 110 110" role="img" aria-label="risk '+score+'"><circle cx="55" cy="55" r="'+r+'" fill="none" stroke="var(--border)" stroke-width="10"/>'+
 '<circle cx="55" cy="55" r="'+r+'" fill="none" stroke="'+BANDC[band]+'" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 55 55)"/>'+
 '<text x="55" y="58" text-anchor="middle" font-size="26" font-weight="700" fill="currentColor">'+score+'</text><text x="55" y="76" text-anchor="middle" font-size="10" fill="currentColor" opacity=".6">/ 100 risk</text></svg>';}
function renderCard(root,r,act){
 let filter='all';
 const draw=()=>{
  const list=r.issues.filter(i=>filter==='all'||i.severity===filter);
  const counts={};r.issues.forEach(i=>counts[i.severity]=(counts[i.severity]||0)+1);
  root.innerHTML='<div class="wrap"><div class="head">'+dial(r.score,r.band)+'<div><span class="band" style="background:'+BANDC[r.band]+'">'+r.band.toUpperCase()+' RISK</span> <span class="muted">confidence: '+esc(r.confidence)+'</span>'+
  '<div class="title">'+esc(r.product.title||'(unknown product)')+'</div><div class="muted">'+esc(r.category?r.category.label:'category not detected')+(r.product.seller?' · '+esc(r.product.seller):'')+(r.product.price?' · '+esc(r.product.price):'')+'</div></div></div>'+
  '<div class="basis">ℹ️ '+esc(r.basis)+(r.live?'<br>🛰️ Live CVE check: '+esc(r.live.status)+(r.live.delta?' (+'+r.live.delta+')':'')+' — '+esc(r.live.note):'')+'</div>'+
  (r.components&&r.components.length?'<div class="chips">'+r.components.map(c=>'<span>'+esc(c.query)+' · '+esc(c.kind)+'</span>').join('')+'</div>':'')+
  '<div class="filters">'+['all','critical','high','medium','low'].filter(k=>k==='all'||counts[k]).map(k=>'<button data-f="'+k+'" class="'+(k===filter?'on':'')+'">'+k+(k==='all'?' ('+r.issues.length+')':' ('+counts[k]+')')+'</button>').join('')+'</div>'+
  list.map((i,n)=>'<details class="issue" style="--sev:'+SEV[i.severity]+'"'+(n<2?' open':'')+'><summary><span class="sev">'+esc(i.severity)+'</span><span>'+esc(i.title)+'</span></summary><div class="body">'+esc(i.explanation)+
   (i.matched?'<div class="muted">matched: “'+esc(i.matched)+'”</div>':'')+(i.mitigation?'<div class="mit">🛡️ '+esc(i.mitigation)+'</div>':'')+
   (i.references.length?'<div class="refs">'+i.references.map(x=>'<a data-url="'+esc(x.url)+'">'+esc(x.title)+(x.ids?' — '+esc(x.ids.join(', ')):'')+'</a>').join('')+'</div>':'')+'</div></details>').join('')+
  (r.positives.length?'<h3>Positive signals</h3>'+r.positives.map(p=>'<div class="pos">✔ '+esc(p.title)+'</div>').join(''):'')+
  (r.cves.length?'<h3>Related CVEs (device families / SDKs)</h3><div class="chips">'+r.cves.map(c=>'<span>'+esc(c)+'</span>').join('')+'</div>':'')+
  '<div class="actions"><button data-ask="alt">🔎 Suggest safer alternatives</button><button data-ask="harden">🛠️ How do I harden it?</button>'+(r.product.url?'<button data-url="'+esc(r.product.url)+'">↗ Open listing</button>':'')+'</div>'+
  '<p class="muted">'+esc(r.disclaimer)+'</p></div>';
 };
 root.addEventListener('click',e=>{const t=e.target.closest('[data-f],[data-url],[data-ask]');if(!t)return;
  if(t.dataset.f){filter=t.dataset.f;draw();return}
  if(t.dataset.url){e.preventDefault();act.link(t.dataset.url);return}
  const name=r.product.title||r.product.url||'this product';
  act.ask(t.dataset.ask==='alt'?'Suggest 3 safer alternatives to "'+name+'" (risk '+r.score+'/100, '+(r.category?r.category.label:'')+'), preferring local-first devices with published security-update policies.':
   'Give me a step-by-step hardening checklist for "'+name+'" addressing: '+r.issues.slice(0,5).map(i=>i.title).join('; ')+'.');});
 draw();
}
`;

/** MCP Apps template (static; data arrives via ui/notifications/tool-result). */
export function mcpAppTemplateHtml(): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Security score card</title><style>${CSS}</style></head>
<body><div id="root"><div class="wrap muted">Scoring product…</div></div>
<script type="module">${extAppsBundle()}</script>
<script type="module">
${RENDER_JS}
const { App, applyDocumentTheme, applyHostStyleVariables, applyHostFonts } = window.McpExtApps;
const root = document.getElementById('root');
const app = new App({ name: 'gadget-security-scorecard', version: '0.1.0' });
const applyCtx = (ctx) => {
  if (!ctx) return;
  if (ctx.theme) { applyDocumentTheme(ctx.theme); document.documentElement.dataset.theme = ctx.theme; }
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
};
const act = {
  link: (url) => app.openLink({ url }),
  ask: (text) => app.sendMessage({ role: 'user', content: [{ type: 'text', text }] }),
};
app.ontoolinput = (p) => { const u = p?.arguments?.url || p?.arguments?.title; if (u) root.innerHTML = '<div class="wrap muted">Scoring ' + esc(u) + '…</div>'; };
app.ontoolresult = (res) => {
  const r = res?.structuredContent;
  if (r && typeof r.score === 'number') renderCard(root, r, act);
  else root.innerHTML = '<div class="wrap">' + esc((res?.content || []).map(c => c.text || '').join('\\n')) + '</div>';
};
app.onhostcontextchanged = applyCtx;
await app.connect();
applyCtx(app.getHostContext());
</script></body></html>`;
}

/** Legacy MCP-UI embedded resource HTML (data baked in; MCP-UI postMessage actions). */
export function legacyCardHtml(r: ScoreResult): string {
  const data = JSON.stringify(r).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${CSS}</style></head>
<body><div id="root"></div>
<script>
${RENDER_JS}
const post = (msg) => window.parent.postMessage(msg, '*');
renderCard(document.getElementById('root'), ${data}, {
  link: (url) => post({ type: 'link', payload: { url } }),
  ask: (prompt) => post({ type: 'prompt', payload: { prompt } }),
});
const ro = new ResizeObserver(() => post({ type: 'ui-size-change', payload: { height: document.documentElement.scrollHeight } }));
ro.observe(document.body);
post({ type: 'ui-lifecycle-iframe-ready' });
</script></body></html>`;
}
