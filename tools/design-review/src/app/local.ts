// The tool only answers itself: it listens on 127.0.0.1, and a request that names another host, or that changes
// something from a page served elsewhere, is refused, so a page in the reader's browser cannot reach it through DNS
// rebinding or a cross-site form.

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** Whether a request names this machine as its host and, when it comes from a page, that page is this tool's own. */
export function isLocalRequest(request: Request): boolean {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (!LOCAL_HOSTS.has(host.replace(/:\d+$/, ""))) return false;
  const origin = request.headers.get("origin");
  if (origin === null) return request.method === "GET" || request.method === "HEAD" || isFromNoPage(request);
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

// An agent's MCP client sends no Origin; a browser always does on a cross-origin POST, so a POST without one is a
// local program, which the host check already limits to this machine.
const isFromNoPage = (request: Request): boolean => request.headers.get("sec-fetch-site") === null;
