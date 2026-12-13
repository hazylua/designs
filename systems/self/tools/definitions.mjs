// Where a system's components and patterns live. Tooling, not part of the definition: plain Node, no dependencies.
//
// The core is components/ and patterns/. An extension is a folder in extensions/ with its own components/ and patterns/:
// pieces kept for one kind of tool, such as a chat, that are not common building blocks. Names are unique across both.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * Every definition of one kind ("components" or "patterns") in the system at `root`, core first and then each
 * extension by name: { name, file, extension }, where file is relative to root and extension is null for the core.
 */
export function definitionFiles(root, kind) {
  const list = (dir) => (existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(".json")).sort() : []);
  const out = list(kind).map((f) => ({ name: f.replace(/\.json$/, ""), file: `${kind}/${f}`, extension: null }));
  const extDir = join(root, "extensions");
  const exts = existsSync(extDir) ? readdirSync(extDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
  for (const ext of exts) for (const f of list(`extensions/${ext}/${kind}`)) out.push({ name: f.replace(/\.json$/, ""), file: `extensions/${ext}/${kind}/${f}`, extension: ext });
  return out;
}
