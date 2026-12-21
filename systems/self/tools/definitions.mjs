import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function definitionFiles(root, kind) {
  const list = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(".json")).sort() : []);
  const out = list(kind).map((f) => ({ name: f.replace(/\.json$/, ""), file: `${kind}/${f}`, extension: null }));
  const extDir = join(root, "extensions");
  const exts = existsSync(extDir) ? readdirSync(extDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
  for (const ext of exts) for (const f of list(`extensions/${ext}/${kind}`)) out.push({ name: f.replace(/\.json$/, ""), file: `extensions/${ext}/${kind}/${f}`, extension: ext });
  return out;
}
