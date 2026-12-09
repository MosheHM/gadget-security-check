// Renders the score card UI (fetched from the MCP endpoint via resources/read) with saved tool
// results, acting as a minimal MCP Apps host, and saves PNG screenshots.
// Run from the repo root (needs puppeteer-core and Chrome; set CHROME_PATH if needed).
// Usage: node screenshots.mjs <endpoint> <resultsDir> <outDir> name1 name2 ...
import puppeteer from "puppeteer-core";
import { readFileSync, mkdirSync } from "node:fs";

const [endpoint, dir, out, ...names] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "resources/read", params: { uri: "ui://gadget-security/score-card" } }) });
const tpl = (await r.json()).result.contents[0].text;

const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome", headless: true, args: ["--no-sandbox"] });
for (const name of names) {
  const sc = JSON.parse(readFileSync(`${dir}/${name}.json`, "utf8"));
  const host = `<!doctype html><html><body style="margin:0;background:#fff">
<iframe id="f" sandbox="allow-scripts" style="width:720px;height:2400px;border:0;display:block"></iframe>
<script>
const f=document.getElementById('f');
window.addEventListener('message',(e)=>{ if(e.source!==f.contentWindow)return; const m=e.data;
  if(m.method==='ui/initialize') f.contentWindow.postMessage({jsonrpc:'2.0',id:m.id,result:{protocolVersion:m.params.protocolVersion,hostInfo:{name:'screenshot-host',version:'1'},hostCapabilities:{openLinks:{}},hostContext:{theme:'light'}}},'*');
  if(m.method==='ui/notifications/size-changed' && m.params?.height) f.style.height=Math.ceil(m.params.height)+'px';
  if(m.method==='ui/notifications/initialized') f.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:{content:[],structuredContent:RESULT}},'*');
});
f.srcdoc=TPL;
</script></body></html>`.replace("RESULT", () => JSON.stringify(sc)).replace("TPL", () => JSON.stringify(tpl).replace(/<\/script/gi, "<\\/script"));
  const page = await browser.newPage();
  await page.setViewport({ width: 720, height: 1000, deviceScaleFactor: 2 });
  await page.setContent(host);
  const frame = await (await page.waitForSelector("#f")).contentFrame();
  await frame.waitForSelector(".dial", { timeout: 15000 });
  const h = await frame.evaluate(() => document.documentElement.scrollHeight);
  await page.evaluate((h) => { document.getElementById("f").style.height = h + "px"; }, h);
  await new Promise((res) => setTimeout(res, 300));
  const el = await page.$("#f");
  await el.screenshot({ path: `${out}/${name}.png` });
  console.log(name, "score", await frame.$eval(".dial text", (t) => t.textContent), "height", h);
  await page.close();
}
await browser.close();
