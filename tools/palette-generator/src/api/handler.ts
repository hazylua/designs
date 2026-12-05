// The HTTP API as a plain fetch handler: a web-standard Request in, a Response out. Astro's endpoint and the
// Cloudflare Worker both call it, so the API behaves the same on any host.
import { inputFromQuery, OPERATIONS, type Operation } from "./operations.ts";
import type { ApiError } from "./wire.ts";

// The API is public, read-only and uses no cookies, so any origin may call it (browser-based AI tools included).
export const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "content-type, accept, mcp-protocol-version",
  "access-control-max-age": "86400",
};

const json = (status: number, body: unknown, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body, null, 2), { status, headers: { "content-type": "application/json; charset=utf-8", ...CORS_HEADERS, ...headers } });

const failure = (status: number, error: ApiError, headers?: Record<string, string>): Response => json(status, { error }, headers);

// Config errors (unknown palette, cycle, out-of-range number) are well-formed requests the generator can't use.
const statusOf = (code: string): number => (code === "invalid-request" ? 400 : 422);

async function readInput(request: Request, op: Operation): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  if (request.method === "GET") return { ok: true, value: inputFromQuery(op, new URL(request.url).searchParams) };
  const text = await request.text();
  if (text.trim() === "") return { ok: true, value: {} };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    return { ok: false, response: failure(400, { code: "invalid-request", detail: { message: `body is not JSON: ${(e as Error).message}` } }) };
  }
}

/**
 * Answers a request for `api/<path>`. GET takes query parameters, POST a JSON body; both return JSON. Errors are
 * `{ error: { code, detail } }` with 400 (malformed request), 404 (no such operation), 405 (other methods) or 422
 * (a config the generator can't use).
 */
export async function respondToApi(request: Request, path: string): Promise<Response> {
  const op = OPERATIONS.find((o) => o.path === path);
  if (!op) return failure(404, { code: "not-found", detail: { path, operations: OPERATIONS.map((o) => o.path) } });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method !== "GET" && request.method !== "POST") {
    return failure(405, { code: "method-not-allowed", detail: { method: request.method } }, { allow: "GET, POST, OPTIONS" });
  }

  const raw = await readInput(request, op);
  if (!raw.ok) return raw.response;
  const parsed = op.input.safeParse(raw.value);
  if (!parsed.success)
    return failure(400, { code: "invalid-request", detail: { issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) } });

  const result = op.run(parsed.data);
  return result.ok ? json(200, result.value) : failure(statusOf(result.error.code), result.error);
}
