// Install links and snippets. Kept in sync with ../docs/INSTALL.md and ../scripts/install-links.mjs.
export const NAME = "gadget-security-check";
export const MCP_URL = "https://gadget-security-check.vercel.app/mcp";
export const API_BASE = "https://gadget-security-check.vercel.app";
export const REPO = "https://github.com/MosheHM/gadget-security-check";

const enc = encodeURIComponent;
const b64 = (s: string) => btoa(s);

export interface OneClick {
  id: string;
  label: string;
  href: string;
  note: string;
}

export function oneClickLinks(): OneClick[] {
  const remote = JSON.stringify({ url: MCP_URL });
  const vscode = JSON.stringify({ type: "http", url: MCP_URL });
  const kiro = JSON.stringify({ url: MCP_URL, disabled: false, autoApprove: [] });
  return [
    { id: "cursor", label: "Cursor", note: "Opens Cursor", href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${enc(NAME)}&config=${enc(b64(remote))}` },
    { id: "vscode", label: "VS Code", note: "With GitHub Copilot", href: `https://vscode.dev/redirect/mcp/install?name=${enc(NAME)}&config=${enc(vscode)}` },
    { id: "vscode-insiders", label: "VS Code Insiders", note: "Preview build", href: `https://insiders.vscode.dev/redirect/mcp/install?name=${enc(NAME)}&config=${enc(vscode)}&quality=insiders` },
    { id: "kiro", label: "Kiro", note: "Amazon's agentic IDE", href: `https://kiro.dev/launch/mcp/add?name=${enc(NAME)}&config=${enc(kiro)}` },
    { id: "lmstudio", label: "LM Studio", note: "Local models", href: `lmstudio://add_mcp?name=${enc(NAME)}&config=${enc(b64(remote))}` },
    {
      id: "goose",
      label: "Goose",
      note: "Block's agent",
      href: `goose://extension?url=${enc(MCP_URL)}&transport=streamable_http&id=${NAME}&name=${enc("Gadget Security Check")}&description=${enc("Security risk scores for gadgets, with live CVE lookups")}`,
    },
  ];
}

export interface Snippet {
  id: string;
  label: string;
  where: string;
  lang: "bash" | "json" | "yaml" | "text";
  code: string;
}

const mcpServers = (extra: Record<string, unknown>) => JSON.stringify({ mcpServers: { [NAME]: extra } }, null, 2);

export const SNIPPETS: Snippet[] = [
  { id: "claude-code", label: "Claude Code", where: "Terminal", lang: "bash", code: `claude mcp add --transport http ${NAME} ${MCP_URL}` },
  { id: "codex", label: "Codex CLI", where: "Terminal", lang: "bash", code: `codex mcp add ${NAME} --url ${MCP_URL}` },
  { id: "gemini", label: "Gemini CLI", where: "Terminal (extension)", lang: "bash", code: `gemini extensions install ${REPO}` },
  {
    id: "claude",
    label: "Claude",
    where: "claude.ai and Claude Desktop",
    lang: "text",
    code: `Settings → Connectors → Add custom connector\nName: Gadget Security Check\nURL:  ${MCP_URL}\nAuthentication: none`,
  },
  {
    id: "chatgpt",
    label: "ChatGPT",
    where: "Developer mode",
    lang: "text",
    code: `Settings → Apps → Create (developer mode)\nName: Gadget Security Check\nMCP server URL: ${MCP_URL}\nAuthentication: No authentication`,
  },
  { id: "cursor", label: "Cursor", where: "~/.cursor/mcp.json", lang: "json", code: mcpServers({ url: MCP_URL }) },
  {
    id: "vscode",
    label: "VS Code",
    where: ".vscode/mcp.json",
    lang: "json",
    code: JSON.stringify({ servers: { [NAME]: { type: "http", url: MCP_URL } } }, null, 2),
  },
  { id: "windsurf", label: "Windsurf", where: "~/.codeium/windsurf/mcp_config.json", lang: "json", code: mcpServers({ serverUrl: MCP_URL }) },
  { id: "antigravity", label: "Antigravity", where: "Manage MCP servers → View raw config", lang: "json", code: mcpServers({ serverUrl: MCP_URL }) },
  { id: "cline", label: "Cline", where: "cline_mcp_settings.json", lang: "json", code: mcpServers({ url: MCP_URL, type: "streamableHttp" }) },
  { id: "zed", label: "Zed", where: "settings.json", lang: "json", code: JSON.stringify({ context_servers: { [NAME]: { url: MCP_URL } } }, null, 2) },
  {
    id: "continue",
    label: "Continue",
    where: ".continue/mcpServers/gadget-security-check.yaml",
    lang: "yaml",
    code: `name: Gadget Security Check\nversion: 0.0.1\nschema: v1\nmcpServers:\n  - name: ${NAME}\n    type: streamable-http\n    url: ${MCP_URL}`,
  },
  {
    id: "goose",
    label: "Goose",
    where: "~/.config/goose/config.yaml",
    lang: "yaml",
    code: `extensions:\n  ${NAME}:\n    name: Gadget Security Check\n    type: streamable_http\n    uri: ${MCP_URL}\n    enabled: true\n    timeout: 300`,
  },
  {
    id: "jetbrains",
    label: "JetBrains AI",
    where: "Settings → AI Assistant → MCP → Add → As JSON",
    lang: "json",
    code: mcpServers({ url: MCP_URL }),
  },
  {
    id: "copilot-cli",
    label: "Copilot CLI",
    where: "~/.copilot/mcp-config.json",
    lang: "json",
    code: mcpServers({ type: "http", url: MCP_URL, tools: ["*"] }),
  },
  {
    id: "docker",
    label: "Docker",
    where: "Self-host (port 8080)",
    lang: "bash",
    code: `git clone ${REPO}.git\ncd gadget-security-check && docker compose up -d\n# MCP endpoint: http://localhost:8080/mcp`,
  },
  {
    id: "rest",
    label: "REST / OpenAPI",
    where: "Any stack, no MCP needed",
    lang: "bash",
    code: `curl -X POST ${API_BASE}/v1/score_product \\\n  -H 'content-type: application/json' \\\n  -d '{"title":"Mini WiFi IP camera, P2P, 1080p"}'\n\n# OpenAPI 3.0 description\ncurl ${API_BASE}/openapi.json`,
  },
];
