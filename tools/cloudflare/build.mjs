// Builds what hazylua.dev/designs/* serves into dist/, whose root is the domain's root. The repository owns the path
// named after it, and below that the paths follow the repository's folders:
//   designs/index.html                 the page at /designs/, listing what the repository publishes
//   designs/systems/                   the design systems' site, from `node tools/preview.mjs --site`
//   designs/tools/index.html           the page at /designs/tools/, listing the tools published here
//   designs/tools/palette-generator/   the palette generator's static files (its Astro build's dist/client/); its API and
//                                      MCP routes run in worker.ts, not from files
//   _headers                   a text type for files without an extension (VERSION), which a browser would otherwise download
// Tooling, not part of any definition: Node 22.18 or later, and pnpm for the palette generator's build.
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");
const root = join(dist, "designs"); // the path this repository owns on hazylua.dev, by its name

// The page's own text, by identifier.
const LOCALE = "en";
const MESSAGES = {
  "repo.title": "designs",
  "repo.intro": "hazylua's design systems, and the tools built for them.",
  "repo.systems": "Design systems: their tokens, components and specifications",
  "repo.tools": "Tools",
  "tools.title": "designs: tools",
  "tools.intro": "Tools built in the designs repository.",
  "tools.paletteGenerator": "Palette generator: tonal palettes for Self from a few source colors, checked in light and dark mode, with a JSON API and an MCP server",
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [join(repo, "tools", "preview.mjs"), "--site", join(root, "systems")], { stdio: "inherit" });
rmSync(join(root, "systems", ".preview-site")); // the site's own marker, not something to serve
const paletteGenerator = join(repo, "tools", "palette-generator");
execFileSync("pnpm", ["install", "--frozen-lockfile"], { cwd: paletteGenerator, stdio: "inherit" });
execFileSync("pnpm", ["build"], { cwd: paletteGenerator, stdio: "inherit" });
cpSync(join(paletteGenerator, "dist", "client"), join(root, "tools", "palette-generator"), { recursive: true });

// A plain list page for a folder: its title, a line, and links to what it holds.
const listing = (folder, title, intro, links) =>
  writeFileSync(
    join(root, folder, "index.html"),
    `<!doctype html>
<html lang="${LOCALE}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:Canvas;color:CanvasText;font:15px/1.5 system-ui,sans-serif}main{max-inline-size:80ch;margin-inline:auto;padding:24px 16px;display:grid;gap:12px}h1,p,ul{margin:0}h1{font-size:1.125rem}a{color:LinkText}</style>
</head><body><main><h1>${esc(title)}</h1><p>${esc(intro)}</p><ul>${links.map((r) => `<li><a href="${esc(r.path)}">${esc(r.text)}</a></li>`).join("")}</ul></main></body></html>
`,
  );
listing(".", MESSAGES["repo.title"], MESSAGES["repo.intro"], [
  { path: "systems/", text: MESSAGES["repo.systems"] },
  { path: "tools/", text: MESSAGES["repo.tools"] },
]);
listing("tools", MESSAGES["tools.title"], MESSAGES["tools.intro"], [{ path: "palette-generator/", text: MESSAGES["tools.paletteGenerator"] }]);

// Files without an extension are text here (VERSION); say so, by their public path.
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const bare = walk(dist).filter((f) => !/\.[^/\\]+$/.test(f.split(/[/\\]/).pop()));
writeFileSync(join(dist, "_headers"), bare.map((f) => `/${relative(dist, f).split("\\").join("/")}\n  Content-Type: text/plain; charset=utf-8\n`).join(""));
console.log(`dist/ ready: ${walk(dist).length} files for /designs/`);
