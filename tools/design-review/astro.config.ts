import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";

// A local tool: it reads and writes this repository's systems and commits to it, so it is never deployed. It listens
// on 127.0.0.1 only, and src/middleware.ts refuses requests that name another host or come from another page.
export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  server: { host: "127.0.0.1", port: 5311 },
});
