/** Tiny TTL cache: in-memory + JSON files on disk (survives restarts). */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { cfg } from "./config.js";

const mem = new Map<string, { exp: number; v: unknown }>();
let diskOk = true;
try {
  mkdirSync(cfg.cacheDir, { recursive: true, mode: 0o700 });
} catch {
  diskOk = false;
}

const file = (key: string) => join(cfg.cacheDir, createHash("sha256").update(key).digest("hex").slice(0, 32) + ".json");

export function cacheGet<T>(key: string): T | undefined {
  const m = mem.get(key);
  if (m && m.exp > Date.now()) return m.v as T;
  if (!diskOk) return undefined;
  const f = file(key);
  if (!existsSync(f)) return undefined;
  try {
    const d = JSON.parse(readFileSync(f, "utf8"));
    if (d.exp > Date.now()) {
      mem.set(key, d);
      return d.v as T;
    }
  } catch {
    /* ignore */
  }
  return undefined;
}

export function cacheSet(key: string, v: unknown, ttlMs: number) {
  const d = { exp: Date.now() + ttlMs, v };
  mem.set(key, d);
  if (!diskOk) return;
  try {
    writeFileSync(file(key), JSON.stringify(d), { mode: 0o600 });
  } catch {
    /* ignore */
  }
}

export async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== undefined) return hit;
  const v = await fn();
  cacheSet(key, v, ttlMs);
  return v;
}
