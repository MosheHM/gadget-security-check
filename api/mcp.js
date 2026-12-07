// Vercel Node.js function: Streamable HTTP MCP endpoint (stateless) + /health.
// Built output (dist/) is produced by `npm run build` during the Vercel build.
import { handleHttp } from "../dist/http.js";

export default async function handler(req, res) {
  await handleHttp(req, res);
}
