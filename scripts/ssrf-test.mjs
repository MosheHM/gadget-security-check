// SSRF guard tests: private/local/non-http URLs must be refused; the guard must not break public URLs' validation.
import { assertPublicHttpUrl, ipBlocked } from "../dist/netGuard.js";
let failures = 0;
const check = (c, m) => { console.log(`${c ? "PASS" : "FAIL"} ${m}`); if (!c) failures++; };
const blocked = async (u) => { try { await assertPublicHttpUrl(u); return false; } catch { return true; } };

for (const u of ["http://127.0.0.1/", "http://169.254.169.254/latest/meta-data/", "http://10.0.0.5/", "http://192.168.1.1/", "http://172.16.0.1/", "http://100.64.0.1/", "http://[::1]/", "http://[fd00::1]/", "http://[::ffff:127.0.0.1]/", "http://localhost/", "http://foo.internal/", "file:///etc/passwd", "ftp://example.com/", "https://user:pw@example.com/", "https://www.aliexpress.com:8443/item/1.html", "not a url"])
  check(await blocked(u), `refused: ${u}`);
check(!ipBlocked("198.18.0.1"), "198.18.0.0/15 fake-IP egress proxies not treated as private");
check(!ipBlocked("8.8.8.8") && !ipBlocked("2606:4700::1111"), "public IPs allowed");

// Guarded HTTP fetch of a local server: refused before connecting (server is never hit)
import { createServer } from "node:http";
let hit = false;
const srv = createServer((_, res) => { hit = true; res.end("<title>local</title>"); }).listen(0, "127.0.0.1");
await new Promise((r) => srv.on("listening", r));
const port = srv.address().port;
const { fetchProductFull } = await import("../dist/fetchProduct.js");
process.env.HEADLESS = "off";
const r = await fetchProductFull(`http://127.0.0.1:${port}/item/123.html`);
check(r.status === "blocked" && /SSRF guard/.test(r.note) && !hit, `fetchProductFull refuses 127.0.0.1 and never connects (status=${r.status})`);
srv.close();

console.log(`\n${failures ? "SSRF TEST FAILED" : "SSRF TEST PASSED"} (${failures} failures)`);
process.exit(failures ? 1 : 0);
