// Builds what hazylua.dev/github/* and hazylua.dev/tools/* serve into dist/, whose root is the domain's root:
//   github/designs/            this repository's site, from `node tools/preview.mjs --site`
//   github/index.html          the page at /github/, listing the repositories served here
//   tools/palette-generator/   the palette generator, from `node tools/palette-generator/site.mjs --site`
//   tools/index.html           the page at /tools/, listing the tools served here
//   _headers                   a text type for files without an extension (VERSION), which a browser would otherwise download
// Tooling, not part of any definition: plain Node 22 or later, no dependencies beyond cf for deploying.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");

// The page's own text, by identifier.
const LOCALE = "en";
const MESSAGES = {
  "github.title": "hazylua on GitHub",
  "github.intro": "Pages built from hazylua's repositories.",
  "github.designs": "designs: hazylua's design systems, their tokens, components and specifications",
  "tools.title": "hazylua's tools",
  "tools.intro": "Tools built in hazylua's repositories.",
  "tools.paletteGenerator": "Palette generator: tonal palettes for Self from a few source colors, checked in light and dark mode",
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [join(repo, "tools", "preview.mjs"), "--site", join(dist, "github", "designs")], { stdio: "inherit" });
rmSync(join(dist, "github", "designs", ".preview-site")); // the site's own marker, not something to serve
execFileSync(process.execPath, [join(repo, "tools", "palette-generator", "site.mjs"), "--site", join(dist, "tools", "palette-generator")], { stdio: "inherit" });

// A plain list page for a folder: its title, a line, and links to what it holds.
const listing = (folder, title, intro, links) =>
  writeFileSync(
    join(dist, folder, "index.html"),
    `<!doctype html>
<html lang="${LOCALE}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:Canvas;color:CanvasText;font:15px/1.5 system-ui,sans-serif}main{max-inline-size:80ch;margin-inline:auto;padding:24px 16px;display:grid;gap:12px}h1,p,ul{margin:0}h1{font-size:1.125rem}a{color:LinkText}</style>
</head><body><main><h1>${esc(title)}</h1><p>${esc(intro)}</p><ul>${links.map((r) => `<li><a href="${esc(r.path)}">${esc(r.text)}</a></li>`).join("")}</ul></main></body></html>
`,
  );
listing("github", MESSAGES["github.title"], MESSAGES["github.intro"], [{ path: "designs/", text: MESSAGES["github.designs"] }]);
listing("tools", MESSAGES["tools.title"], MESSAGES["tools.intro"], [{ path: "palette-generator/", text: MESSAGES["tools.paletteGenerator"] }]);

// Files without an extension are text here (VERSION); say so, by their public path.
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const bare = walk(dist).filter((f) => !/\.[^/\\]+$/.test(f.split(/[/\\]/).pop()));
writeFileSync(join(dist, "_headers"), bare.map((f) => `/${relative(dist, f).split("\\").join("/")}\n  Content-Type: text/plain; charset=utf-8\n`).join(""));
console.log(`dist/ ready: ${walk(dist).length} files for /github/ and /tools/`);
