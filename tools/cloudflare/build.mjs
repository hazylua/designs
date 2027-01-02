import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSelfWeb, SELF_WEB, selfWebHeaders } from "./self-web.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const dist = join(here, "dist");
const root = join(dist, "designs");

const LOCALE = "en";
const MESSAGES = {
  "repo.title": "designs",
  "repo.systems": "Design systems",
  "repo.tools": "Tools",
  "repo.selfWeb": "SELF Web",
  "selfWeb.title": "SELF Web",
  "selfWeb.current": "self-web.min.css (current, {version})",
  "selfWeb.version": "{version}/self-web.min.css",
  "selfWeb.components": "Components",
  "tools.title": "designs: tools",
  "tools.paletteGenerator": "Palette generator",
  "tools.selfWebPreview": "SELF Web preview",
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

const listing = (folder, title, links) =>
  writeFileSync(
    join(root, folder, "index.html"),
    `<!doctype html>
<html lang="${LOCALE}" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
<style>:root{color-scheme:light dark}body{margin:0;background:Canvas;color:CanvasText;font:15px/1.5 system-ui,sans-serif}main{max-inline-size:80ch;margin-inline:auto;padding:24px 16px;display:grid;gap:12px}h1,ul{margin:0}h1{font-size:1.125rem}a{color:LinkText}</style>
</head><body><main><h1>${esc(title)}</h1><ul>${links.map((r) => `<li><a href="${esc(r.path)}">${esc(r.text)}</a></li>`).join("")}</ul></main></body></html>
`,
  );
listing(".", MESSAGES["repo.title"], [
  { path: "systems/", text: MESSAGES["repo.systems"] },
  { path: "tools/", text: MESSAGES["repo.tools"] },
  { path: `${SELF_WEB}/`, text: MESSAGES["repo.selfWeb"] },
]);
listing(SELF_WEB, MESSAGES["selfWeb.title"], [
  { path: "self-web.min.css", text: text("selfWeb.current", { version: selfWeb.current }) },
  { path: "examples/components.html", text: MESSAGES["selfWeb.components"] },
  { path: "../../../../tools/self-web-preview/", text: MESSAGES["tools.selfWebPreview"] },
  ...selfWeb.versions.map((version) => ({ path: `${version}/self-web.min.css`, text: text("selfWeb.version", { version }) })),
]);
listing("tools", MESSAGES["tools.title"], [
  { path: "palette-generator/", text: MESSAGES["tools.paletteGenerator"] },
  { path: "self-web-preview/", text: MESSAGES["tools.selfWebPreview"] },
]);

const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]));
const slashes = (path) => path.split(sep).join("/");
copyFileSync(join(repo, "brand", "icons", "self.svg"), join(root, "icon.svg"));
const PALETTE_GENERATOR_ICON = "tools/palette-generator/icon.svg";
copyFileSync(join(repo, "brand", "icons", "palette-generator.svg"), join(root, PALETTE_GENERATOR_ICON));
const sources = join(root, "systems", "~");
const isRepositoryFile = (file) => file.startsWith(sources + sep) && existsSync(join(repo, relative(sources, file)));
for (const file of walk(root).filter((f) => f.endsWith(".html") && !isRepositoryFile(f))) {
  const page = readFileSync(file, "utf8");
  if (/<link[^>]+rel="icon"/.test(page) || !page.includes("</title>")) continue;
  const folder = slashes(dirname(relative(root, file)));
  const icon = posix.relative(folder, folder.startsWith(posix.dirname(PALETTE_GENERATOR_ICON)) ? PALETTE_GENERATOR_ICON : "icon.svg");
  writeFileSync(file, page.replace("</title>", `</title><link rel="icon" type="image/svg+xml" href="${encodeURI(icon)}">`));
}
const bare = walk(dist).filter((f) => !/\.[^/\\]+$/.test(f.split(/[/\\]/).pop()));
writeFileSync(
  join(dist, "_headers"),
  bare.map((f) => `/${relative(dist, f).split("\\").join("/")}\n  Content-Type: text/plain; charset=utf-8\n`).join("") + selfWebHeaders(selfWeb.versions),
);
console.log(`dist/ ready: ${walk(dist).length} files for /designs/`);
