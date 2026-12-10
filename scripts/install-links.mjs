// One-click install links for the hosted server. Run `node scripts/install-links.mjs` to print Markdown.
// The unit test (scripts/unit-test.mjs) decodes every link to make sure the embedded config is intact.
export const NAME = "gadget-security-check";
export const URL_MCP = "https://gadget-security-check.vercel.app/mcp";

const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
const enc = encodeURIComponent;

/** Each entry: label, url, and the config object that the link embeds (for tests). */
export function links() {
  const remote = { url: URL_MCP };
  const vscode = { type: "http", url: URL_MCP };
  return {
    cursor: { label: "Cursor", config: remote, url: `cursor://anysphere.cursor-deeplink/mcp/install?name=${enc(NAME)}&config=${enc(b64(JSON.stringify(remote)))}` },
    vscode: { label: "VS Code", config: vscode, url: `https://vscode.dev/redirect/mcp/install?name=${enc(NAME)}&config=${enc(JSON.stringify(vscode))}` },
    vscodeInsiders: { label: "VS Code Insiders", config: vscode, url: `https://insiders.vscode.dev/redirect/mcp/install?name=${enc(NAME)}&config=${enc(JSON.stringify(vscode))}&quality=insiders` },
    kiro: { label: "Kiro", config: { url: URL_MCP, disabled: false, autoApprove: [] }, url: `https://kiro.dev/launch/mcp/add?name=${enc(NAME)}&config=${enc(JSON.stringify({ url: URL_MCP, disabled: false, autoApprove: [] }))}` },
    lmstudio: { label: "LM Studio", config: remote, url: `lmstudio://add_mcp?name=${enc(NAME)}&config=${enc(b64(JSON.stringify(remote)))}` },
    goose: { label: "Goose", config: null, url: `goose://extension?url=${enc(URL_MCP)}&transport=streamable_http&id=${NAME}&name=${enc("Gadget Security Check")}&description=${enc("Security risk scores for gadgets, with live CVE lookups")}` },
  };
}

/** Decode the embedded config of a link (used by tests). */
export function decodeConfig(key, url) {
  const q = new URL(url.replace(/^(cursor|lmstudio|goose):/, "https:")).searchParams;
  const raw = q.get("config");
  if (!raw) return null;
  return JSON.parse(key === "cursor" || key === "lmstudio" ? Buffer.from(raw, "base64").toString("utf8") : raw);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const [k, v] of Object.entries(links())) console.log(`${k}: ${v.url}\n`);
}
