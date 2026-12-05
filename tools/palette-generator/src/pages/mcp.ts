import type { APIRoute } from "astro";
import { respondToMcp } from "../mcp/index.ts";

export const prerender = false;

export const ALL: APIRoute = ({ request }) => respondToMcp(request);
