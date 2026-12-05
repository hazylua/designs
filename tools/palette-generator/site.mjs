// Serves the page locally, or writes it as a static site for any host. Plain Node 22 or later, no dependencies.
//   node tools/palette-generator/site.mjs                  serves http://127.0.0.1:5311/
//   node tools/palette-generator/site.mjs --port 8080      on another port
//   node tools/palette-generator/site.mjs --site <folder>  writes the page and its modules to <folder>
// Every link in the page is relative, so the folder works under any path, such as /designs/tools/palette-generator/.
import { cpSync, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
// What the page needs, and nothing else from this folder (no CLI, tests or examples).
const PUBLISHED = ["index.html", "app.mjs", "messages.mjs", "engine", "vendor"];
const TYPES = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const siteDir = opt("--site");
if (siteDir) {
  const out = resolve(siteDir);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const p of PUBLISHED) cpSync(join(here, p), join(out, p), { recursive: true });
  console.log(`palette generator written to ${out}`);
} else {
  const port = Number(opt("--port") ?? 5311);
  createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^[/\\]+/, "") || "index.html";
    const top = path.split(sep)[0].split("/")[0];
    const file = join(here, path);
    let ok = PUBLISHED.includes(top) && file.startsWith(here + sep);
    try {
      ok &&= statSync(file).isFile();
    } catch {
      ok = false;
    }
    if (!ok) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "text/plain; charset=utf-8" }).end(readFileSync(file));
  }).listen(port, "127.0.0.1", () => console.log(`palette generator at http://127.0.0.1:${port}/`));
}
