// The Worker that serves hazylua.dev/designs/*, and the same at its workers.dev address: static files only, no code. Each
// repository published on hazylua.dev has its own Worker, named hazylua-<repository>, which owns the path named after the
// repository and nothing outside it. `node build.mjs` writes the files to dist/, whose root is the domain's root, and
// `cf deploy dist` uploads them. Hosting is a platform choice, kept here in
// tools/ apart from the definitions: Cloudflare, because hazylua.dev's DNS is there and a Worker can serve one path of
// the domain, which a Pages project cannot.
import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "hazylua-designs",
    compatibilityDate: "2026-11-20",
    // A second address on workers.dev, beside the domain's routes below: some network filters block a young domain such
    // as hazylua.dev but let workers.dev through. Both serve the same files under /designs.
    workersDev: true,
    assets: {
      // /x/ serves x/index.html and /x serves x.html, so the site's README.md.html pages also answer at README.md.
      htmlHandling: "auto-trailing-slash",
    },
    triggers: [
      triggers.fetch({ pattern: "hazylua.dev/designs", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/designs/*", zone: "hazylua.dev" }),
    ],
  },
});
