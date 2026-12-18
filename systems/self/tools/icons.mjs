// The icon catalog: icons/catalog.json names every glyph a component, pattern or interface may draw. Tooling, not part
// of the definition: plain Node, no dependencies.
//
//   node systems/self/tools/icons.mjs <lucide-static package folder>
//
// writes the catalog's Lucide glyphs again from that package's icons/<name>.svg files (npm pack lucide-static@<version>
// and unpack it), keeping the glyphs Self draws itself. It refuses a package whose version is not the catalog's, so a
// version change is a deliberate edit of icons/catalog.json first.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const defaultRoot = resolve(here, "..");

/** The catalog at `root`: { source, grid, glyphs }, or null when the system has none. */
export function loadCatalog(root = defaultRoot) {
  const file = join(root, "icons", "catalog.json");
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null;
}

/** The drawing elements of a Lucide SVG file: [tag, attributes] for each path, circle, line, rect, polyline, polygon or ellipse. */
export function svgNodes(svg) {
  const nodes = [];
  for (const m of svg.matchAll(/<(path|circle|line|rect|polyline|polygon|ellipse)\b([^>]*?)\/?>/g)) {
    const attrs = Object.fromEntries([...m[2].matchAll(/([a-z][a-z0-9-]*)="([^"]*)"/g)].map((a) => [a[1], /^-?\d+(\.\d+)?$/.test(a[2]) ? Number(a[2]) : a[2]]));
    nodes.push([m[1], attrs]);
  }
  return nodes;
}

/** Problems with a catalog's shape: each glyph comes from lucide (with its Lucide name) or self, and draws something. */
export function catalogProblems(catalog) {
  const out = [];
  if (!catalog?.source?.version) out.push("icons/catalog.json names no source version");
  for (const [name, g] of Object.entries(catalog?.glyphs ?? {})) {
    if (!/^[a-z][a-z0-9-]*$/.test(name)) out.push(`icons/catalog.json: ${name} is not a lowercase hyphenated name`);
    if (g.source !== "lucide" && g.source !== "self") out.push(`icons/catalog.json ${name}: source is lucide or self`);
    if (!Array.isArray(g.nodes) || !g.nodes.length) out.push(`icons/catalog.json ${name}: draws nothing`);
    // An element with no attributes draws nothing: a line read without x1/y1/x2/y2 vanished from three glyphs.
    for (const [tag, attrs] of Array.isArray(g.nodes) ? g.nodes : []) if (!Object.keys(attrs ?? {}).length) out.push(`icons/catalog.json ${name}: a ${tag} has no attributes`);
  }
  return out;
}

function main() {
  const pkg = process.argv[2];
  if (!pkg) {
    console.error("usage: node systems/self/tools/icons.mjs <lucide-static package folder>");
    process.exit(2);
  }
  const file = join(defaultRoot, "icons", "catalog.json");
  const catalog = JSON.parse(readFileSync(file, "utf8"));
  const version = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8")).version;
  if (version !== catalog.source.version) {
    console.error(`the package is lucide-static ${version}; the catalog pins ${catalog.source.version}. Change the catalog's version first.`);
    process.exit(1);
  }
  for (const [name, g] of Object.entries(catalog.glyphs)) {
    if (g.source !== "lucide") continue;
    g.nodes = svgNodes(readFileSync(join(pkg, "icons", `${g.lucide ?? name}.svg`), "utf8"));
  }
  writeFileSync(file, catalogText(catalog));
  console.log(`wrote icons/catalog.json from lucide-static ${version}`);
}

/** The catalog as written: one glyph to a line. */
export function catalogText(catalog) {
  const { glyphs, ...head } = catalog;
  const top = JSON.stringify(head, null, 2).replace(/\n}$/, "");
  const lines = Object.entries(glyphs).map(([n, g]) => `    ${JSON.stringify(n)}: ${JSON.stringify(g)}`);
  return `${top},\n  "glyphs": {\n${lines.join(",\n")}\n  }\n}\n`;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
