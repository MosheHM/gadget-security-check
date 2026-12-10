/**
 * Optional plain-HTTP/OpenAPI wrapper around the MCP tools, for agent frameworks and
 * platforms that speak OpenAPI / function calling instead of MCP (LangChain tools,
 * OpenAI function calling, Copilot Studio custom connectors, plain curl).
 *
 *   GET  /openapi.json            OpenAPI 3.0 description generated from the real tool list
 *   POST /v1/score_product        same inputs and result as the MCP tool
 *   POST /v1/search_vulnerabilities
 *   POST /v1/list_heuristics
 *
 * Calls go through an in-memory MCP client, so validation, SSRF protection and results are
 * identical to /mcp. Read-only tools only.
 */
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { createServer } from "./mcp.js";
import { VERSION } from "./version.js";

/** Tools exposed over REST (the ChatGPT-convention search/fetch pair and server_status stay MCP-only). */
export const REST_TOOLS = ["score_product", "search_vulnerabilities", "list_heuristics"] as const;
export type RestTool = (typeof REST_TOOLS)[number];

export function isRestTool(name: string): name is RestTool {
  return (REST_TOOLS as readonly string[]).includes(name);
}

async function withClient<T>(fn: (c: Client) => Promise<T>): Promise<T> {
  const server = createServer({ transport: "http" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await server.connect(a);
  const client = new Client({ name: "rest-wrapper", version: VERSION });
  await client.connect(b);
  try {
    return await fn(client);
  } finally {
    await client.close();
    await server.close();
  }
}

export interface RestResult {
  status: number;
  body: unknown;
}

export async function callRestTool(tool: RestTool, args: unknown): Promise<RestResult> {
  if (args !== undefined && (typeof args !== "object" || args === null || Array.isArray(args))) {
    return { status: 400, body: { error: "Request body must be a JSON object." } };
  }
  const r = await withClient((c) => c.callTool({ name: tool, arguments: (args as Record<string, unknown>) ?? {} }, undefined, { timeout: 110_000 }));
  if (r.isError) {
    const text = (r.content as any[])?.find((x) => x.type === "text")?.text ?? "Tool error";
    return { status: 400, body: { error: text } };
  }
  return { status: 200, body: r.structuredContent ?? { text: (r.content as any[])?.find((x) => x.type === "text")?.text } };
}

/** JSON Schema (2020-12) -> the OpenAPI 3.0 subset: drop keywords 3.0 does not know, express null as nullable. */
function toOas30(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(toOas30);
  if (!node || typeof node !== "object") return node;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
    if (k === "$schema" || k === "propertyNames" || k === "$id") continue;
    if (k === "const") { out.enum = [v]; continue; }
    if (k === "type" && Array.isArray(v)) {
      const types = v.filter((t) => t !== "null");
      out.type = types[0] ?? "string";
      if (types.length < v.length) out.nullable = true;
      continue;
    }
    out[k] = toOas30(v);
  }
  return out;
}

let specCache: unknown;
export async function openApiSpec(baseUrl: string): Promise<unknown> {
  // Cache everything except `servers`, which depends on the request's Host header.
  if (specCache) return { ...(specCache as object), servers: [{ url: baseUrl }] };
  const tools = (await withClient((c) => c.listTools())).tools.filter((t) => isRestTool(t.name));
  const paths: Record<string, unknown> = {};
  for (const t of tools) {
    const schema = toOas30(t.inputSchema) as Record<string, unknown>;
    paths[`/v1/${t.name}`] = {
      post: {
        operationId: t.name,
        summary: t.title ?? t.name,
        description: t.description,
        requestBody: { required: true, content: { "application/json": { schema } } },
        responses: {
          "200": { description: "Tool result (the MCP structuredContent).", content: { "application/json": { schema: { type: "object", additionalProperties: true } } } },
          "400": { description: "Invalid input or the tool refused the request (for example a private-network URL).", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
          "429": { description: "Rate limit exceeded." },
        },
      },
    };
  }
  specCache = {
    openapi: "3.0.3",
    info: {
      title: "Gadget Security Check",
      version: VERSION,
      description:
        "Security risk scores for consumer electronics and IoT gadgets from AliExpress, Amazon, Temu, eBay, Shein, Banggood, Wish and other shops, with live CVE cross-reference (NVD, CIRCL, GitHub, CISA KEV). Read-only. The same tools are available as an MCP server at /mcp. Independent project, not affiliated with any store.",
      license: { name: "MIT", url: "https://github.com/MosheHM/gadget-security-check/blob/main/LICENSE" },
      contact: { url: "https://github.com/MosheHM/gadget-security-check/issues" },
    },
    paths,
    components: { schemas: { Error: { type: "object", properties: { error: { type: "string" } }, required: ["error"] } } },
  };
  return { ...(specCache as object), servers: [{ url: baseUrl }] };
}
