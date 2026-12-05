// The tool's server routes as one fetch handler, for hosts that run code beside static files (the Cloudflare Worker
// in designs/tools/cloudflare). Astro's own endpoints in src/pages/ call the same handlers.
import { respondToApi } from "../api/index.ts";
import { respondToMcp } from "../mcp/index.ts";
import { BASE_PATH } from "./paths.ts";

/** Answers the API and MCP paths below BASE_PATH; null for anything else, which the host serves as a static file. */
export function respondToServerRoute(request: Request): Promise<Response> | null {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(BASE_PATH)) return null;
  const rest = pathname.slice(BASE_PATH.length);
  if (rest === "mcp") return respondToMcp(request);
  if (rest.startsWith("api/")) return respondToApi(request, rest.slice("api/".length));
  return null;
}

export { BASE_PATH };
