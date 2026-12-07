/** Structured JSON logging to stderr (stdout is reserved for the stdio MCP transport). Secrets are redacted. */
import { cfg, redact } from "./config.js";

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof LEVELS;

export function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  if (LEVELS[level] < LEVELS[cfg.logLevel]) return;
  const line = JSON.stringify({ ts: new Date().toISOString(), level, msg, ...fields });
  process.stderr.write(redact(line) + "\n");
}
