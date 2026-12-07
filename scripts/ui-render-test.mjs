// Renders both UIs in headless Chrome. For the MCP Apps template we act as a minimal
// host: answer ui/initialize, then push ui/notifications/tool-result with a real result.
import puppeteer from "puppeteer-core";
import { readFileSync } from "node:fs";

const CHROME = process.env.CHROME_PATH ?? "/usr/bin/google-chrome";
const tpl = readFileSync(new URL("../examples/score-card-template.html", import.meta.url), "utf8");
const legacy = readFileSync(new URL("../examples/legacy-card-sample.html", import.meta.url), "utf8");
const result = JSON.parse(readFileSync(new URL("../examples/3-apps-host-carplay.json", import.meta.url), "utf8"));

const hostPage = `<!doctype html><html><body style="margin:0">
<iframe id="f" sandbox="allow-scripts" style="width:760px;height:900px;border:0"></iframe>
<script>
window.log=[];
const f=document.getElementById('f');
window.addEventListener('message',(e)=>{
  if(e.source!==f.contentWindow)return; const m=e.data; window.log.push(m.method||('resp:'+m.id));
  if(m.method==='ui/initialize'){
    f.contentWindow.postMessage({jsonrpc:'2.0',id:m.id,result:{protocolVersion:m.params.protocolVersion,hostInfo:{name:'test-host',version:'1'},hostCapabilities:{openLinks:{}},hostContext:{theme:'light'}}},'*');
  }
  if(m.method==='ui/notifications/initialized'){
    f.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-input',params:{arguments:{title:'test'}}},'*');
    f.contentWindow.postMessage({jsonrpc:'2.0',method:'ui/notifications/tool-result',params:RESULT},'*');
  }
});
f.srcdoc=TPL;
</script></body></html>`
  .replace("RESULT", () => JSON.stringify(result))
  .replace("TPL", () => JSON.stringify(tpl).replace(/<\/script/gi, "<\\/script"));

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
let ok = true;
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.setViewport({ width: 780, height: 920 });
  await page.setContent(hostPage);
  const frame = await (await page.waitForSelector("#f")).contentFrame();
  await frame.waitForSelector(".dial", { timeout: 15000 });
  const score = await frame.$eval(".dial text", (t) => t.textContent);
  const n = await frame.$$eval(".issue", (els) => els.length);
  console.log("MCP Apps template rendered: score", score, "issues", n, "protocol msgs", await page.evaluate(() => window.log));
  await page.screenshot({ path: "examples/screenshot-mcp-apps.png" });
  if (errors.length) { console.log("errors:", errors); ok = false; }

  const p2 = await browser.newPage();
  await p2.setViewport({ width: 780, height: 900 });
  await p2.setContent(legacy);
  await p2.waitForSelector(".dial");
  console.log("Legacy MCP-UI card rendered: score", await p2.$eval(".dial text", (t) => t.textContent));
  await p2.screenshot({ path: "examples/screenshot-legacy-mcp-ui.png", fullPage: true });
} catch (e) { console.error(e); ok = false; }
await browser.close();
console.log(ok ? "UI RENDER PASSED" : "UI RENDER FAILED");
process.exit(ok ? 0 : 1);
