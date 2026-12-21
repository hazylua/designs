import { respondToApi } from "../api/index.ts";
import { respondToMcp } from "../mcp/index.ts";
import { BASE_PATH } from "./paths.ts";

export function respondToServerRoute(request: Request): Promise<Response> | null {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(BASE_PATH)) return null;
  const rest = pathname.slice(BASE_PATH.length);
  if (rest === "mcp") return respondToMcp(request);
  if (rest.startsWith("api/")) return respondToApi(request, rest.slice("api/".length));
  return null;
}

export { BASE_PATH };
