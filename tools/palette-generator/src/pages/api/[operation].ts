import type { APIRoute } from "astro";
import { respondToApi } from "../../api/index.ts";

export const prerender = false;

export const ALL: APIRoute = ({ request, params }) => respondToApi(request, params["operation"] ?? "");
