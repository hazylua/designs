import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";
import { BASE_PATH } from "./src/app/paths.ts";

export default defineConfig({
  base: BASE_PATH,
  output: "static",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
});
