#!/usr/bin/env node
/**
 * aliexpress-security-mcp entry point.
 *   stdio (default):           node dist/server.js
 *   Streamable HTTP (hosted):  node dist/server.js --http      (or MCP_TRANSPORT=http; PORT, HOST)
 */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { cfg, capabilities } from "./config.js";
import { createServer } from "./mcp.js";
import { startHttp } from "./http.js";
import { findChrome, closeBrowser } from "./headless.js";
import { log } from "./log.js";
import { VERSION } from "./version.js";

let shuttingDown = false;
function shutdown(signal: string, close?: (cb: () => void) => void) {
  if (shuttingDown) return;
  shuttingDown = true;
  log("info", "shutting down", { signal });
  const force = setTimeout(() => process.exit(0), 10_000);
  force.unref();
  const done = () => void closeBrowser().finally(() => process.exit(0));
  if (close) close(done);
  else done();
}

if (cfg.transport === "http") {
  const srv = startHttp();
  for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => shutdown(sig, (cb) => srv.close(() => cb())));
} else {
  const server = createServer({ transport: "stdio" });
  for (const sig of ["SIGINT", "SIGTERM"] as const) process.on(sig, () => shutdown(sig));
  process.stdin.on("close", () => shutdown("stdin-close"));
  await server.connect(new StdioServerTransport());
  const caps = capabilities();
  log("info", "started", { version: VERSION, transport: "stdio", legacyUi: cfg.legacyUi, headless: caps.headless, chrome: !!findChrome(), nvdApiKey: caps.nvdApiKey, githubToken: caps.githubToken, aliexpressApi: caps.aliexpressApi });
}
