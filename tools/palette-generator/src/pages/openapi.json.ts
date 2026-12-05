import type { APIRoute } from "astro";
import { buildOpenApi } from "../api/index.ts";

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildOpenApi(import.meta.env.BASE_URL), null, 2), { headers: { "content-type": "application/json" } });
