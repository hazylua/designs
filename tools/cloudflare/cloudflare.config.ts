// The Worker that serves hazylua.dev/github/* and hazylua.dev/tools/*, and the same at its workers.dev address: static files only, no code. `node build.mjs`
// writes them to dist/, whose root is the domain's root, and `cf deploy dist` uploads them. The name stays hazylua-github,
// from when it served /github alone: renaming would create a new Worker and leave this one behind. Hosting is a platform choice, kept here in
// tools/ apart from the definitions: Cloudflare, because hazylua.dev's DNS is there and a Worker can serve one path of
// the domain, which a Pages project cannot.
import { defineConfig, triggers } from "cf/config";

export default defineConfig({
  worker: {
    name: "hazylua-github",
    compatibilityDate: "2026-11-20",
    // A second address on workers.dev, beside the domain's routes below: some network filters block a young domain such
    // as hazylua.dev but let workers.dev through. Both serve the same files under /github and /tools.
    workersDev: true,
    assets: {
      // /x/ serves x/index.html and /x serves x.html, so the site's README.md.html pages also answer at README.md.
      htmlHandling: "auto-trailing-slash",
    },
    triggers: [
      triggers.fetch({ pattern: "hazylua.dev/github", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/github/*", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/tools", zone: "hazylua.dev" }),
      triggers.fetch({ pattern: "hazylua.dev/tools/*", zone: "hazylua.dev" }),
    ],
  },
});
