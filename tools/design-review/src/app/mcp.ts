import { respondToMcp } from "../mcp/index.ts";
import { describeError } from "./errors.ts";

/** The MCP endpoint, with the screen's address for each session taken from the request's own origin. */
export const answerMcp = (request: Request): Promise<Response> =>
  respondToMcp(request, { screenOf: (id) => new URL(`/sessions/${id}`, request.url).href, describe: describeError });
