// The system's manifest: one file an agent reads first, naming everything the system has and where it is defined.
// Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
//   node systems/self/tools/manifest.mjs           prints the manifest
//   node systems/self/tools/manifest.mjs --write   writes manifest.json; the check fails when that file is not what this writes
//
// Every entry repeats something a definition holds, so the manifest is written from the files, never by hand. It holds
// names, short descriptions and choices; a component's or pattern's full definition stays in its own file.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { definitionFiles } from "./definitions.mjs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "./resolve.mjs";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const KINDS = ["color", "size", "line-height", "opacity", "duration", "ease", "font", "shadow"];
const PALETTE = /^color-palette-/;

/** The manifest of the system in `dir`, built from its files alone. Throws when a file it reads is not JSON. */
export function buildManifest(dir = here) {
  const json = (file) => JSON.parse(readFileSync(join(dir, file), "utf8"));
  const list = (folder, suffix) => (existsSync(join(dir, folder)) ? readdirSync(join(dir, folder)).filter((f) => f.endsWith(suffix)).sort() : []);
  const resolver = json("tokens.resolver.json");
  const refs = (sources) => sources.map((s) => s.$ref);

  // Every token by kind, with the files that give it a value: tokens.json, or each context of a modifier.
  const files = [...refs(resolver.sets.foundation.sources), ...Object.values(resolver.modifiers).flatMap((m) => Object.values(m.contexts).flatMap(refs))];
  const tokens = {};
  const palette = [];
  for (const file of files) {
    for (const [name, t] of Object.entries(json(file))) {
      if (name.startsWith("$")) continue;
      if (PALETTE.test(name)) {
        palette.push(name);
        continue;
      }
      const kind = KINDS.find((k) => name.startsWith(`${k}-`)) ?? "other";
      const entry = ((tokens[kind] ??= {})[name] ??= { type: t.$type, description: t.$description, in: [] });
      entry.in.push(file);
    }
  }

  // The parts that declare Desk or Room, by part; absent when none does.
  const surfacesOf = (def) => {
    const found = (def.anatomy ?? []).filter((p) => p.surface).map((p) => [p.part, p.surface]);
    return found.length ? { surfaces: Object.fromEntries(found) } : {};
  };
  const components = definitionFiles(dir, "components").map(({ file, extension }) => {
    const c = json(file);
    return {
      name: c.name,
      file,
      ...(extension ? { extension } : {}),
      description: c.description,
      axes: Object.fromEntries((c.axes ?? []).map((a) => [a.axis, { default: a.default, values: Object.keys(a.values), ...(a.per ? { per: a.per } : {}) }])),
      states: (c.states ?? []).map((s) => s.state),
      grounds: (c.grounds ?? []).map(unbrace),
      slots: (c.anatomy ?? []).filter((p) => p.type === "slot").map((p) => p.part),
      ...surfacesOf(c),
    };
  });
  const patterns = definitionFiles(dir, "patterns").map(({ file, extension }) => {
    const p = json(file);
    return {
      name: p.name,
      file,
      ...(extension ? { extension } : {}),
      kind: p.kind,
      description: p.description,
      grounds: (p.grounds ?? []).map(unbrace),
      regions: (p.anatomy ?? []).filter((x) => x.type === "slot").map((x) => x.part),
      states: (p.states ?? []).map((s) => s.state),
      ...surfacesOf(p),
    };
  });
  const rules = json("rules.json").rules.map((r) => ({ id: r.id, title: r.title, level: r.level, scope: r.scope }));
  const examples = list("examples", ".interface.json").map((f) => {
    const x = json(`examples/${f}`);
    const resolved = `examples/${f.replace(/\.interface\.json$/, ".resolved.json")}`;
    return { name: x.name, description: x.description, interface: `examples/${f}`, ...(existsSync(join(dir, resolved)) ? { resolved } : {}) };
  });

  return {
    $schema: "schemas/manifest.schema.json",
    name: basename(dir),
    title: resolver.name,
    version: readFileSync(join(dir, "VERSION"), "utf8").trim(),
    read: { specification: "STYLES.md", guide: "README.md", rules: "rules.json", changelog: "CHANGELOG.md" },
    contexts: Object.fromEntries(Object.entries(resolver.modifiers).map(([name, m]) => [name, { description: m.description, default: m.default, values: Object.keys(m.contexts) }])),
    tokens: { resolver: "tokens.resolver.json", palette: { ...(existsSync(join(dir, "palettes.json")) ? { source: "palettes.json" } : {}), names: palette.sort() }, ...sortKeys(tokens, (group) => sortKeys(group)) },
    components,
    patterns,
    rules,
    schemas: Object.fromEntries(list("schemas", ".schema.json").map((f) => [f.replace(/\.schema\.json$/, ""), `schemas/${f}`])),
    examples,
    resolution: {
      order: "STYLES.md §5 Resolution",
      looks: "schemas/components.schema.json",
      interface: "schemas/interface.schema.json",
      resolved: "schemas/resolved.schema.json",
    },
    tools: {
      check: "node systems/self/tools/check.mjs",
      resolve: "node systems/self/tools/resolve.mjs <interface>",
      query: "node systems/self/tools/query.mjs <operation> [<json>]",
      statedValues: "node systems/self/tools/stated-values.mjs --write",
      release: "node systems/self/tools/release.mjs <version> < entry.md",
    },
  };
}

const unbrace = (v) => (typeof v === "string" ? v.replace(/^\{|\}$/g, "") : v);
const sortKeys = (o, each = (v) => v) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, each(o[k])]));

/** The manifest as it is written to manifest.json, laid out as the resolved files are. */
export const manifestText = (dir = here) => format(buildManifest(dir)) + "\n";

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--write")) {
    writeFileSync(join(here, "manifest.json"), manifestText());
    console.error("wrote manifest.json");
  } else process.stdout.write(manifestText());
}
