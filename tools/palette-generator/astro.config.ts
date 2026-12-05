import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import { BASE_PATH } from "./src/app/paths.ts";

// The page, openapi.json and llms.txt are built as static files; only the API and MCP routes run on a server. The
// Node adapter makes `node dist/server/entry.mjs` serve everything on any machine. On Cloudflare, the designs Worker
// serves dist/client and answers the same routes from src/app/server.ts (see ../cloudflare).
export default defineConfig({
  base: BASE_PATH,
  output: "static",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
});
