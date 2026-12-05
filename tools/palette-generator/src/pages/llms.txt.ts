import type { APIRoute } from "astro";
import { buildLlmsTxt } from "../api/index.ts";

export const GET: APIRoute = () => new Response(buildLlmsTxt(import.meta.env.BASE_URL), { headers: { "content-type": "text/plain; charset=utf-8" } });
