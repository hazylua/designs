// Questions an agent asks the design system before and while writing an interface, answered from the definitions.
// Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
//   node systems/self/tools/query.mjs --list                  every operation, with its input as JSON Schema
//   node systems/self/tools/query.mjs <operation> [<json>]    one answer as JSON; <json> is the input, or - to read it
//                                                             from standard input. Exits 1 when the input is wrong
//
//   node systems/self/tools/query.mjs component '{"name":"button"}'
//   node systems/self/tools/query.mjs find_patterns '{"words":"table of results with filters"}'
//   node systems/self/tools/query.mjs validate_interface "{\"interface\": $(cat my-screen.interface.json)}"
//
// Every answer is read from the files as they are when the command runs, so a running server that spawns it per
// question never answers from a stale copy. tools/design-review's MCP server offers each operation as a tool.
import { spawnSync } from "node:child_process";
import { definitionFiles } from "./definitions.mjs";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildManifest } from "./manifest.mjs";
import { format } from "./resolve.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const json = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const NAME = { type: "string", pattern: "^[a-z][a-z0-9-]*$" };
const INTERFACE = { type: "object", description: "An interface, as schemas/interface.schema.json gives it." };

/** A wrong input: the answer says what to change, and the command exits 1. */
class InputError extends Error {}
const need = (ok, message) => {
  if (!ok) throw new InputError(message);
};

/* ---------------------------------------------------------------- answers */

function definition(folder, name) {
  need(typeof name === "string" && /^[a-z][a-z0-9-]*$/.test(name), "name is a lowercase name, such as button");
  const file = definitionFiles(root, folder).find((d) => d.name === name)?.file;
  need(file, `${name} is not in ${folder}/ or an extension; get_manifest lists every name`);
  return { file, definition: json(file) };
}

/** The system loaded and checked, as tools/check.mjs exports it. Loaded once per command. */
const loaded = async () => import("./check.mjs");

async function tokens({ kind, names, match, context = {} } = {}) {
  const { system } = await loaded();
  const combo = { ...system.defaults, ...context };
  const set = system.sets.find((s) => Object.entries(combo).every(([k, v]) => s.combo[k] === v));
  need(set, `no context ${JSON.stringify(context)}: get_manifest lists each context's values`);
  const chain = (name) => {
    const via = [];
    for (let v = set.defs[name]?.$value; typeof v === "string" && /^\{[^{}]+\}$/.test(v); v = set.defs[v.slice(1, -1)]?.$value) via.push(v.slice(1, -1));
    return via;
  };
  const shown = (v) => (v && v.colorSpace ? v.hex + (v.alpha === undefined ? "" : Math.round(v.alpha * 255).toString(16).padStart(2, "0")) : v);
  const out = Object.keys(set.defs)
    .filter((n) => !kind || n.startsWith(`${kind}-`))
    .filter((n) => !names || names.includes(n))
    .filter((n) => !match || n.includes(match) || (set.defs[n].$description ?? "").toLowerCase().includes(String(match).toLowerCase()))
    .sort()
    .map((n) => ({ name: n, type: set.defs[n].$type, description: set.defs[n].$description, value: shown(set.tokens[n]), ...(chain(n).length ? { via: chain(n) } : {}) }));
  return { context: combo, tokens: out };
}

function rules({ level, scope, ids } = {}) {
  const styles = readFileSync(join(root, "STYLES.md"), "utf8").split(/\r?\n/);
  return json("rules.json")
    .rules.filter((r) => (!level || r.level === level) && (!scope || r.scope === scope) && (!ids || ids.includes(r.id)))
    .map((r) => ({ ...r, text: styles.find((l) => l.includes(r.quote))?.trim() ?? null }));
}

// Words too common to tell patterns apart.
const STOP = new Set("a an and are as at be by for from in into is it its of on or that the this to with without each every one".split(" "));
const wordsOf = (text) => String(text).toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => !STOP.has(w) && w.length > 1) ?? [];
// The same word in another form (table, tables; filter, filtering) shares its first five letters, or is the whole word.
const stem = (w) => w.slice(0, 5);

/**
 * Patterns whose name, purpose, parts or held components share words with the requirement. A word counts 3 in the
 * name, 2 in the purpose and 1 elsewhere, once each at its best; most first, then by name.
 */
function findPatterns({ words } = {}) {
  need(typeof words === "string" && words.trim(), "words is the requirement in plain words");
  const asked = [...new Set(wordsOf(words).map(stem))];
  const found = definitionFiles(root, "patterns")
    .map(({ file: f }) => {
      const p = json(f);
      const rest = [...(p.anatomy ?? []).flatMap((x) => [x.part, x.description, x.component, ...(x.accepts?.components ?? []), ...(x.accepts?.patterns ?? [])]), ...(p.states ?? []).map((s) => s.state)];
      const weights = new Map();
      for (const [text, weight] of [[rest.filter(Boolean).join(" "), 1], [p.description, 2], [p.name.replace(/-/g, " "), 3]]) for (const w of wordsOf(text).map(stem)) weights.set(w, weight);
      const score = asked.reduce((sum, w) => sum + (weights.get(w) ?? 0), 0);
      return { name: p.name, kind: p.kind, description: p.description, file: f, score };
    })
    .filter((p) => p.score)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return { words, patterns: found, note: "Ranked by shared words only: read the descriptions and choose. get_manifest lists every pattern." };
}

/** An interface resolved in a context, or the part of its resolved specification a JSON Pointer names. */
async function resolveOne({ interface: iface, context, at } = {}) {
  need(iface && typeof iface === "object" && iface.root, "interface is an interface object, with a root");
  const { system } = await loaded();
  const { resolveInterface } = await import("./resolve.mjs");
  const { spec, problems } = resolveInterface(system, iface, { ...(iface.context ?? {}), ...(context ?? {}) });
  if (at === undefined || at === "") return { problems, resolved: spec };
  need(typeof at === "string" && at.startsWith("/"), "at is a JSON Pointer into the resolved specification, such as /root/fill/stream/0");
  let node = spec;
  for (const key of at.slice(1).split("/").map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"))) {
    need(node !== null && typeof node === "object" && key in node, `${at}: nothing at ${key}`);
    node = node[key];
  }
  return { problems, at, resolved: node };
}

/**
 * An interface checked as the check checks the examples: written into a scratch copy of the system as an example,
 * resolved there, and the whole check run. Returns what the check reports about that interface, and its resolved
 * specification when it passes.
 */
function validateInterface({ interface: iface } = {}) {
  need(iface && typeof iface === "object" && !Array.isArray(iface), "interface is an interface object");
  need(typeof iface.name === "string" && /^[a-z][a-z0-9-]*$/.test(iface.name), "interface.name is a lowercase name, such as settings-screen");
  const scratch = mkdtempSync(join(tmpdir(), "self-validate-"));
  const dir = join(scratch, basename(root));
  try {
    // A plain copy, no links: Windows refuses symlinks without admin rights or Developer Mode.
    cpSync(root, dir, { recursive: true });
    const file = `examples/${iface.name}.interface.json`;
    writeFileSync(join(dir, file), JSON.stringify(iface, null, 2) + "\n");
    for (const tool of ["resolve.mjs", "manifest.mjs"]) spawnSync(process.execPath, [join(dir, "tools", tool), "--write"], { encoding: "utf8" });
    const run = spawnSync(process.execPath, [join(dir, "tools", "check.mjs"), "--json"], { encoding: "utf8", maxBuffer: 1 << 28 });
    let out;
    try {
      out = JSON.parse(run.stdout);
    } catch {
      return { ok: false, problems: [`the check did not run: ${(run.stderr || run.stdout).trim().split("\n")[0]}`] };
    }
    const mine = (m) => m.includes(`examples/${iface.name}.`);
    const problems = out.results.flatMap((r) => r.fails.filter(mine).map((f) => `${r.name}: ${f}`));
    const warnings = out.results.flatMap((r) => r.warns.filter(mine).map((f) => `${r.name}: ${f}`));
    const resolved = problems.length ? undefined : out.resolved.find((r) => r.file === file.replace(/\.interface\.json$/, ".resolved.json"))?.spec;
    return { ok: problems.length === 0, problems, warnings, ...(resolved ? { resolved } : {}) };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** A file of the system, as text: STYLES.md, a schema, a token file. Only inside the system's folder. */
function file({ path } = {}) {
  need(typeof path === "string" && path && !path.startsWith("/") && !path.includes("\\"), "path is a file in the system's folder, such as STYLES.md");
  const full = normalize(join(root, path));
  need(full.startsWith(root + sep) && /\.(md|json)$/.test(full), "path is a .md or .json file in the system's folder");
  need(existsSync(full), `${path} does not exist`);
  return { path, text: readFileSync(full, "utf8") };
}

/* ---------------------------------------------------------------- operations */
// One entry per question, with its input as JSON Schema, so any server can offer them as tools without knowing them.
export const OPERATIONS = {
  get_manifest: {
    description: "Everything the system has, by name: contexts (mode, density), tokens by kind with their meanings, components with their axes, values, states, grounds and slots, patterns with their kind, purpose and regions, rules by id and level, schemas, examples and tools. Read it first, so no name is guessed.",
    input: { type: "object", additionalProperties: false, properties: {} },
    run: () => buildManifest(root),
  },
  get_component: {
    description: "One component's whole definition: parts, looks, axes, states, grounds, conditions, semantics, messages and examples.",
    input: { type: "object", required: ["name"], additionalProperties: false, properties: { name: NAME } },
    run: ({ name }) => definition("components", name),
  },
  get_pattern: {
    description: "One pattern's whole definition: kind, grounds, parts and regions (slots), looks, conditions, states, relations and the rules it applies.",
    input: { type: "object", required: ["name"], additionalProperties: false, properties: { name: NAME } },
    run: ({ name }) => definition("patterns", name),
  },
  find_patterns: {
    description: "Patterns that share words with a requirement, most shared first: a starting point, since choosing a pattern is a judgment. Reads names, purposes, parts and the components they hold.",
    input: { type: "object", required: ["words"], additionalProperties: false, properties: { words: { type: "string", description: "The requirement in plain words." } } },
    run: findPatterns,
  },
  list_tokens: {
    description: "Tokens with their meaning and value in one context: by kind (color, size, line-height, opacity, duration, ease, font, shadow), by name, or by words in the name or description. A value that follows other tokens lists them under via.",
    input: {
      type: "object",
      additionalProperties: false,
      properties: {
        kind: { type: "string" },
        names: { type: "array", items: { type: "string" } },
        match: { type: "string" },
        context: { type: "object", additionalProperties: { type: "string" }, description: "Such as {\"mode\":\"dark\"}; defaults for the rest." },
      },
    },
    run: tokens,
  },
  get_rules: {
    description: "Rules from rules.json with their sentence from STYLES.md: by level (must, should, may), scope (universal, self) or id. A SHOULD can be departed from only with a reason recorded in the interface's deviations; a MUST never.",
    input: {
      type: "object",
      additionalProperties: false,
      properties: { level: { enum: ["must", "should", "may"] }, scope: { enum: ["universal", "self"] }, ids: { type: "array", items: { type: "string" } } },
    },
    run: rules,
  },
  validate_interface: {
    description: "Checks an interface as the check checks the examples: its shape, every name and choice, every slot, the contract (deviations, unsupported), every ground and contrast in every mode and density. Returns ok, the problems to fix, and the resolved specification when it passes.",
    input: { type: "object", required: ["interface"], additionalProperties: false, properties: { interface: INTERFACE } },
    run: validateInterface,
  },
  resolve_interface: {
    description: "Resolves an interface to values, in its own context or another, and explains each one: every property gives its value, the token, the aliases it went through and the look that set it. With at, only that part of the resolved specification.",
    input: {
      type: "object",
      required: ["interface"],
      additionalProperties: false,
      properties: {
        interface: INTERFACE,
        context: { type: "object", additionalProperties: { type: "string" } },
        at: { type: "string", description: "A JSON Pointer into the resolved specification, such as /root/fill/stream/0." },
      },
    },
    run: resolveOne,
  },
  read_file: {
    description: "A file of the system as text: STYLES.md, README.md, a schema, a token file, CHANGELOG.md.",
    input: { type: "object", required: ["path"], additionalProperties: false, properties: { path: { type: "string" } } },
    run: file,
  },
};

/** One operation's answer: { ok: true, value } or { ok: false, error } for a wrong input. */
export async function answer(name, input = {}) {
  const op = OPERATIONS[name];
  if (!op) return { ok: false, error: `${name} is not an operation: ${Object.keys(OPERATIONS).join(", ")}` };
  try {
    return { ok: true, value: await op.run(input ?? {}) };
  } catch (e) {
    if (e instanceof InputError) return { ok: false, error: e.message };
    throw e;
  }
}

/* ---------------------------------------------------------------- command */
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [name, raw] = process.argv.slice(2);
  if (!name || name === "--help") {
    console.error("usage: query.mjs --list | <operation> [<json> | -]");
    process.exit(2);
  }
  if (name === "--list") {
    process.stdout.write(JSON.stringify(Object.entries(OPERATIONS).map(([n, op]) => ({ name: n, description: op.description, input: op.input })), null, 2) + "\n");
  } else {
    let input = {};
    try {
      input = raw === undefined ? {} : JSON.parse(raw === "-" ? readFileSync(0, "utf8") : raw);
    } catch (e) {
      console.error(`the input is not JSON: ${e.message}`);
      process.exit(1);
    }
    const result = await answer(name, input);
    if (!result.ok) {
      console.error(result.error);
      process.exit(1);
    }
    process.stdout.write(format(result.value) + "\n");
  }
}
