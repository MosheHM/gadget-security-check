// Offline unit tests (no network): relevance filter for stemmed CIRCL full-text CVE search.
import { mentionsAllWords, jsonText } from "../dist/vulnSearch.js";
import { links, decodeConfig, URL_MCP } from "./install-links.mjs";

let failures = 0;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) failures++; };
const raw = (o) => jsonText(o);

const lnk = raw({ cveMetadata: { cveId: "CVE-2010-2568" }, containers: { cna: { affected: [{ vendor: "Microsoft", product: "Windows" }], descriptions: [{ lang: "en", value: "Windows Shell in Microsoft Windows XP SP3 allows remote attackers to execute arbitrary code via a crafted .LNK file" }] } } });
const glassfish = raw({ cveMetadata: { cveId: "CVE-2026-2586" }, containers: { cna: { affected: [{ vendor: "Eclipse", product: "Glassfish" }], descriptions: [{ lang: "en", value: "An authenticated RCE in GlassFish's Administration Console." }] } } });
const shellyByProduct = raw({ cveMetadata: { cveId: "CVE-2026-0001" }, containers: { cna: { affected: [{ vendor: "Shelly", product: "Plus 1PM" }], descriptions: [{ lang: "en", value: "Unauthenticated RPC calls in a smart relay." }] } } });
const shellyByRef = raw({ id: "GHSA-xxxx", details: "Smart plug exposes a debug API", references: [{ url: "https://www.shelly.com/security/advisory-1" }] });

check(!mentionsAllWords(lnk, "Shelly"), "stemmed match 'Windows Shell' is dropped for query 'Shelly'");
check(!mentionsAllWords(glassfish, "CamHi"), "unrelated full-text hit is dropped for query 'CamHi'");
check(mentionsAllWords(shellyByProduct, "Shelly"), "record naming the vendor only in affected[] is kept");
check(mentionsAllWords(shellyByRef, "shelly"), "record naming the vendor only in a reference URL is kept");
check(mentionsAllWords(shellyByProduct, "Shelly Plus"), "multi-word query: kept when every word is present");
check(!mentionsAllWords(shellyByProduct, "Shelly Pro"), "multi-word query: dropped when a word is missing");
check(!mentionsAllWords(raw({ product: "x" }), "product"), "JSON field names are not matched");
check(mentionsAllWords(lnk, "a b"), "query with only short words is not filtered");

// One-click install links must embed the right URL and decode cleanly.
for (const [k, v] of Object.entries(links())) {
  if (k === "goose") { check(new URL(v.url.replace("goose:", "https:")).searchParams.get("url") === URL_MCP, "goose link carries the server URL"); continue; }
  const cfg = decodeConfig(k, v.url);
  check(cfg && cfg.url === URL_MCP, `${k} install link decodes to the server URL`);
}
// Static manifests that point at the server must agree on the URL and version.
import { readFileSync } from "node:fs";
const j = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), "utf8"));
const pkg = j("package.json");
check(j("server.json").version === pkg.version && j("manifest.json").version === pkg.version && j("gemini-extension.json").version === pkg.version, "package.json, server.json, manifest.json and gemini-extension.json share one version");
check(j("gemini-extension.json").mcpServers["gadget-security-check"].httpUrl === URL_MCP, "gemini-extension.json points at the hosted server");
check(j("glama.json").maintainers.includes("MosheHM"), "glama.json lists the maintainer");

console.log(`\n${failures ? "UNIT TEST FAILED" : "UNIT TEST PASSED"} (${failures} failures)`);
process.exit(failures ? 1 : 0);
