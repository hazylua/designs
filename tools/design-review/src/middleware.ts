import { defineMiddleware } from "astro:middleware";
import { isLocalRequest } from "./app/local.ts";

export const onRequest = defineMiddleware((context, next) => {
  if (!isLocalRequest(context.request)) return new Response("Only this machine, from this tool's own pages", { status: 403 });
  return next();
});
