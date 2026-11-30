// Builds what hazylua.dev/github/* serves into dist/, whose root is /github/:
//   designs/   this repository's site, from `node tools/preview.mjs --site`
//   index.html the page at /github/, listing the repositories served here
//   _headers   a text type for files without an extension (VERSION), which a browser would otherwise download
// Tooling, not part of any definition: plain Node 22 or later, no dependencies beyond cf for deploying.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");
const BASE = "/github";

// The page's own text, by identifier.
const LOCALE = "en";
const MESSAGES = {
  title: "hazylua on GitHub",
  intro: "Pages built from hazylua's repositories.",
  "repo.designs": "designs: hazylua's design systems, their tokens, components and specifications",
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [join(repo, "tools", "preview.mjs"), "--site", join(dist, "designs")], { stdio: "inherit" });
rmSync(join(dist, "designs", ".preview-site")); // the site's own marker, not something to serve

const repos = [{ path: "designs/", text: MESSAGES["repo.designs"] }];
writeFileSync(
  join(dist, "index.html"),
  `<!doctype html>
<html lang="${LOCALE}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(MESSAGES.title)}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:Canvas;color:CanvasText;font:15px/1.5 system-ui,sans-serif}main{max-inline-size:80ch;margin-inline:auto;padding:24px 16px;display:grid;gap:12px}h1,p,ul{margin:0}h1{font-size:1.125rem}a{color:LinkText}</style>
</head><body><main><h1>${esc(MESSAGES.title)}</h1><p>${esc(MESSAGES.intro)}</p><ul>${repos.map((r) => `<li><a href="${esc(r.path)}">${esc(r.text)}</a></li>`).join("")}</ul></main></body></html>
`,
);

// Files without an extension are text here (VERSION); say so, by their public path.
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const bare = walk(dist).filter((f) => !/\.[^/\\]+$/.test(f.split(/[/\\]/).pop()));
writeFileSync(join(dist, "_headers"), bare.map((f) => `${BASE}/${relative(dist, f).split("\\").join("/")}\n  Content-Type: text/plain; charset=utf-8\n`).join(""));
console.log(`dist/ ready: ${walk(dist).length} files for ${BASE}/`);
