import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSelfWeb, SELF_WEB, selfWebHeaders } from "./self-web.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");
const root = join(dist, "designs");

const LOCALE = "en";
const MESSAGES = {
  "repo.title": "designs",
  "repo.intro": "hazylua's design systems, and the tools built for them.",
  "repo.systems": "Design systems: their tokens, components and specifications",
  "repo.tools": "Tools",
  "repo.selfWeb": "SELF Web: SELF in HTML and CSS, one stylesheet for a page to link",
  "selfWeb.title": "SELF Web",
  "selfWeb.intro": "SELF in HTML and CSS. Link self-web.min.css to use the current release, or a version's folder to keep that release; the fonts sit beside each file.",
  "selfWeb.current": "self-web.min.css: SELF {version}, the current release",
  "selfWeb.version": "{version}/self-web.min.css",
  "selfWeb.components": "Every component, drawn with the current release",
  "tools.title": "designs: tools",
  "tools.intro": "Tools built in the designs repository.",
  "tools.paletteGenerator": "Palette generator: tonal palettes for Self from a few source colors, checked in light and dark mode, with a JSON API and an MCP server",
  "tools.selfWebPreview": "SELF Web preview: everything the SELF Web package gives a page, drawn with nothing but SELF Web",
};
const text = (id, values = {}) => MESSAGES[id].replace(/\{(\w+)\}/g, (_, k) => values[k]);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

rmSync(dist, { recursive: true, force: true });
execFileSync(process.execPath, [join(repo, "tools", "preview.mjs"), "--site", join(root, "systems")], { stdio: "inherit" });
rmSync(join(root, "systems", ".preview-site"));
const selfWeb = buildSelfWeb(repo, root);
const paletteGenerator = join(repo, "tools", "palette-generator");
execFileSync("pnpm", ["install", "--frozen-lockfile"], { cwd: paletteGenerator, stdio: "inherit" });
execFileSync("pnpm", ["build"], { cwd: paletteGenerator, stdio: "inherit" });
cpSync(join(paletteGenerator, "dist", "client"), join(root, "tools", "palette-generator"), { recursive: true });
execFileSync(process.execPath, [join(repo, "tools", "self-web-preview", "build.mjs"), join(root, "tools", "self-web-preview")], { stdio: "inherit" });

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
  { path: `${SELF_WEB}/`, text: MESSAGES["repo.selfWeb"] },
]);
listing(SELF_WEB, MESSAGES["selfWeb.title"], MESSAGES["selfWeb.intro"], [
  { path: "self-web.min.css", text: text("selfWeb.current", { version: selfWeb.current }) },
  { path: "examples/components.html", text: MESSAGES["selfWeb.components"] },
  { path: "../../../../tools/self-web-preview/", text: MESSAGES["tools.selfWebPreview"] },
  ...selfWeb.versions.map((version) => ({ path: `${version}/self-web.min.css`, text: text("selfWeb.version", { version }) })),
]);
listing("tools", MESSAGES["tools.title"], MESSAGES["tools.intro"], [
  { path: "palette-generator/", text: MESSAGES["tools.paletteGenerator"] },
  { path: "self-web-preview/", text: MESSAGES["tools.selfWebPreview"] },
]);

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const bare = walk(dist).filter((f) => !/\.[^/\\]+$/.test(f.split(/[/\\]/).pop()));
writeFileSync(
  join(dist, "_headers"),
  bare.map((f) => `/${relative(dist, f).split("\\").join("/")}\n  Content-Type: text/plain; charset=utf-8\n`).join("") + selfWebHeaders(selfWeb.versions),
);
console.log(`dist/ ready: ${walk(dist).length} files for /designs/`);
