/**
 * Remote MCP server (Streamable HTTP, stateless) for Gemini CLI and other MCP clients.
 *
 *   POST /api/mcp   Authorization: Bearer <ADMIN_MCP_SECRET>
 *
 * Stateless mode creates a fresh server per request, which suits Vercel serverless
 * functions (no sticky sessions needed). Tools live in src/lib/tools.ts.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { bearer, secretMatches } from "@/lib/auth";
import { clientIp, errorResponse, rateLimit } from "@/lib/http";
import { tools } from "@/lib/tools";
import { site } from "@/lib/site";

function buildServer() {
  const server = new McpServer(
    { name: "cricket-tournament", version: "1.0.0" },
    { instructions: `Admin tools for ${site.name}. Teams and matches can be referenced by id or name. Use list_matches / get_match_scorecard to find ids and player names before scoring.` }
  );
  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        inputSchema: tool.schema.shape as any,
        annotations: { destructiveHint: Boolean(tool.destructive), openWorldHint: false },
      },
      async (args: unknown) => {
        try {
          const result = await tool.handler(tool.schema.parse(args ?? {}));
          return { content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }] };
        } catch (err) {
          const res = errorResponse(err);
          const body = (await res.json()) as { error?: string };
          return { isError: true, content: [{ type: "text" as const, text: `Error: ${body.error ?? "failed"}` }] };
        }
      }
    );
  }
  return server;
}

function unauthorized(message: string, status = 401) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32001, message }, id: null }), {
    status,
    headers: { "Content-Type": "application/json", "WWW-Authenticate": 'Bearer realm="mcp"' },
  });
}

async function handle(req: Request) {
  const secret = process.env.ADMIN_MCP_SECRET;
  if (!secret || secret.length < 24) return unauthorized("ADMIN_MCP_SECRET is not configured on the server (min 24 chars).", 503);
  if (!secretMatches(bearer(req), secret)) return unauthorized("Invalid or missing bearer token");
  try {
    rateLimit(`mcp:${clientIp(req)}`, 300, 60 * 1000);
  } catch {
    return unauthorized("Rate limit exceeded", 429);
  }

  const server = buildServer();
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  try {
    return await transport.handleRequest(req);
  } finally {
    // Response bodies are fully buffered in JSON mode, so it's safe to close.
    void transport.close();
    void server.close();
  }
}

export const POST = handle;
export const DELETE = handle;

/** Stateless server: no standalone SSE stream (spec allows 405). */
export async function GET(req: Request) {
  if (!secretMatches(bearer(req), process.env.ADMIN_MCP_SECRET)) return unauthorized("Invalid or missing bearer token");
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code: -32000, message: "Method not allowed. Use POST." }, id: null }), {
    status: 405,
    headers: { "Content-Type": "application/json", Allow: "POST, DELETE" },
  });
}
