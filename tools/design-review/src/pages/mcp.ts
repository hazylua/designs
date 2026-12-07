import type { APIRoute } from "astro";
import { answerMcp } from "../app/mcp.ts";

export const ALL: APIRoute = ({ request }) => answerMcp(request);
