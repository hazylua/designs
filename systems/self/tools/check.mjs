// Checks the design system. Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
// It checks the system in the folder it sits in, wherever it is run from.
//
//   node systems/self/tools/check.mjs                 checks everything below and exits 1 if anything fails
//   node systems/self/tools/check.mjs <app-folder>    also reads <app-folder>/DESIGN_SYSTEM_VERSION and prints every CHANGELOG entry newer than it
//   node systems/self/tools/check.mjs --json          prints the resolved tokens (with each one's file and alias), the contrast pairs
//                                                     (with the tokens each side is made of) and the results as JSON, which
//                                                     tools/preview.mjs at the repository's root draws as a page
//
//   tokens     tokens.resolver.json and every file it names: W3C Design Tokens format 2025.10, each value the right shape for its
//              $type, every alias resolving in every mode and density, and the mode and density files declaring the same tokens
//   contrast   the contrast pairs and series separation STYLES.md asks for, in each mode
//   parity     the values STYLES.md states (color table, type table, named sizes) equal the tokens; no bare type size in Components
//   version    VERSION, the version in tokens.json and the top CHANGELOG entry agree; every Breaking item says what to do ("Do: …");
//              warns when the release tag, v<version>, does not exist yet
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(root, file), "utf8").replace(/\r\n/g, "\n");
const results = [];
let current = null;
const section = (name) => results.push((current = { name, fails: [], warns: [] }));
const fail = (message) => current.fails.push(message);
const warn = (message) => current.warns.push(message);

/* ---------------------------------------------------------------- tokens */
section("tokens");
const TYPES = new Set(["color", "dimension", "number", "duration", "cubicBezier", "fontFamily", "fontWeight", "shadow"]);
const isAlias = (v) => typeof v === "string" && /^\{[^{}.]+\}$/.test(v);
const aliasName = (v) => v.slice(1, -1);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");

function shapeProblem(type, v) {
  if (isAlias(v)) return null;
  switch (type) {
    case "color": {
      if (!v || v.colorSpace !== "srgb" || !Array.isArray(v.components) || v.components.length !== 3) return "a color is { colorSpace: \"srgb\", components: [r, g, b] }";
      if (!v.components.every((c) => isNum(c) && c >= 0 && c <= 1)) return "color components are numbers from 0 to 1";
      if (v.alpha !== undefined && !(isNum(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) return "alpha is a number from 0 to 1";
      if (v.hex !== undefined && v.hex.toLowerCase() !== "#" + v.components.map(hex2).join("")) return `hex ${v.hex} does not match its components`;
      return null;
    }
    case "dimension":
      return v && isNum(v.value) && ["px", "rem"].includes(v.unit) ? null : "a dimension is { value, unit: \"px\" | \"rem\" }";
    case "duration":
      return v && isNum(v.value) && ["ms", "s"].includes(v.unit) ? null : "a duration is { value, unit: \"ms\" | \"s\" }";
    case "number":
      return isNum(v) ? null : "a number";
    case "fontWeight":
      return isNum(v) && v >= 1 && v <= 1000 ? null : "a weight from 1 to 1000";
    case "cubicBezier":
      return Array.isArray(v) && v.length === 4 && v.every(isNum) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1 ? null : "four numbers, x values from 0 to 1";
    case "fontFamily":
      return typeof v === "string" || (Array.isArray(v) && v.length && v.every((s) => typeof s === "string")) ? null : "a name or a list of names";
    case "shadow": {
      if (!v || typeof v !== "object") return "a shadow is { color, offsetX, offsetY, blur, spread }";
      for (const k of ["offsetX", "offsetY", "blur", "spread"]) if (shapeProblem("dimension", v[k])) return `shadow ${k}: ${shapeProblem("dimension", v[k])}`;
      return shapeProblem("color", v.color) && `shadow color: ${shapeProblem("color", v.color)}`;
    }
  }
  return `unknown type ${type}`;
}

/** The tokens of one file, as { name: { $type, $value } }. The format allows groups; this system keeps every name at the top level. */
function tokensOf(file) {
  let json;
  try {
    json = JSON.parse(read(file));
  } catch (e) {
    fail(`${file}: not valid JSON (${e.message})`);
    return {};
  }
  const out = {};
  for (const [name, t] of Object.entries(json)) {
    if (name.startsWith("$")) {
      if (!["$description", "$extensions", "$schema"].includes(name)) fail(`${file}: unknown property ${name}`);
      continue;
    }
    if (/[{}.]/.test(name)) fail(`${file}: "${name}" is not a valid token name (no braces or dots)`);
    if (!t || typeof t !== "object" || !("$value" in t)) {
      fail(`${file}: ${name} has no $value (groups are not used here)`);
      continue;
    }
    if (!TYPES.has(t.$type)) fail(`${file}: ${name} has $type ${JSON.stringify(t.$type)}`);
    else {
      const p = shapeProblem(t.$type, t.$value);
      if (p) fail(`${file}: ${name}: ${p}`);
    }
    if (!t.$description) warn(`${file}: ${name} has no $description`);
    out[name] = t;
  }
  return out;
}

let resolver = {};
try {
  resolver = JSON.parse(read("tokens.resolver.json"));
} catch (e) {
  fail(`tokens.resolver.json: ${e.message}`);
}
if (resolver.version !== "2025.10") fail(`tokens.resolver.json: version is ${JSON.stringify(resolver.version)}, not "2025.10"`);
const refFiles = (sources) => (sources ?? []).map((s) => s.$ref).filter((r) => r && !r.startsWith("#"));
const foundationFiles = Object.values(resolver.sets ?? {}).flatMap((s) => refFiles(s.sources));
const modifiers = Object.fromEntries(Object.entries(resolver.modifiers ?? {}).map(([name, m]) => [name, Object.fromEntries(Object.entries(m.contexts ?? {}).map(([ctx, sources]) => [ctx, refFiles(sources)]))]));
for (const ref of resolver.resolutionOrder ?? []) {
  const [, kind, name] = ref.$ref?.match(/^#\/(sets|modifiers)\/(.+)$/) ?? [];
  if (!kind || !resolver[kind]?.[name]) fail(`tokens.resolver.json: resolutionOrder names ${ref.$ref}, which does not exist`);
}
for (const [name, m] of Object.entries(resolver.modifiers ?? {})) if (!m.contexts?.[m.default]) fail(`tokens.resolver.json: modifier ${name} defaults to "${m.default}", which is not one of its contexts`);
const files = {};
for (const f of [...foundationFiles, ...Object.values(modifiers).flatMap((m) => Object.values(m).flat())]) {
  if (!existsSync(join(root, f))) fail(`tokens.resolver.json names ${f}, which does not exist`);
  else files[f] = tokensOf(f);
}
// A modifier's contexts are alternatives: each must declare the same tokens, or switching mode would leave one undefined.
for (const [name, contexts] of Object.entries(modifiers)) {
  const sets = Object.entries(contexts).map(([ctx, fs]) => [ctx, Object.keys(Object.assign({}, ...fs.map((f) => files[f] ?? {}))).sort().join(",")]);
  for (const [ctx, keys] of sets.slice(1)) if (keys !== sets[0][1]) fail(`${name}: "${ctx}" and "${sets[0][0]}" do not declare the same tokens`);
}
// Every combination of contexts, resolved in resolutionOrder: aliases resolve to a value of the same type.
const combos = Object.entries(modifiers).reduce((acc, [name, contexts]) => acc.flatMap((c) => Object.keys(contexts).map((ctx) => ({ ...c, [name]: ctx }))), [{}]);
const resolved = {};
for (const combo of combos) {
  const merged = {};
  const from = {}; // the file each token's value comes from, for --json
  const take = (f) => {
    Object.assign(merged, files[f]);
    for (const name of Object.keys(files[f] ?? {})) from[name] = f;
  };
  for (const f of foundationFiles) take(f);
  for (const [name, ctx] of Object.entries(combo)) for (const f of modifiers[name][ctx]) take(f);
  const label = Object.values(combo).join("+");
  const value = (name, seen = []) => {
    const t = merged[name];
    if (!t) return undefined;
    if (!isAlias(t.$value)) return t.$value;
    const target = aliasName(t.$value);
    if (seen.includes(target)) return void fail(`${label}: ${name} is part of a circular alias`);
    if (!merged[target]) return void fail(`${label}: ${name} points to {${target}}, which does not exist`);
    if (merged[target].$type !== t.$type) fail(`${label}: ${name} is a ${t.$type} but points to ${target}, a ${merged[target].$type}`);
    return value(target, [...seen, name]);
  };
  const out = {};
  for (const name of Object.keys(merged)) {
    out[name] = value(name);
    const v = merged[name].$value;
    if (merged[name].$type === "shadow" && v && isAlias(v.color)) {
      const c = merged[aliasName(v.color)];
      if (!c) fail(`${label}: ${name}'s color points to ${v.color}, which does not exist`);
      else if (c.$type !== "color") fail(`${label}: ${name}'s color points to ${v.color}, which is not a color`);
    }
  }
  resolved[label] = { combo, tokens: out, defs: merged, from };
}

/* ---------------------------------------------------------------- contrast */
section("contrast");
const hexOf = (c) => (c && c.alpha === undefined ? "#" + c.components.map(hex2).join("") : null); // only opaque colors have a contrast ratio
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const tint = (color, base, p = 0.12) => "#" + rgb(color).map((c, i) => Math.round(c * p + rgb(base)[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
// Chart series: OKLab distance x100, with the Machado, Oliveira and Fernandes (2009) color-blindness simulation at severity 1.0.
const SERIES = [1, 2, 3, 4, 5, 6].map((i) => `series-${i}`);
const CVD = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
};
const linear = (h) => rgb(h).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
const oklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const simulate = (h, kind) => (kind ? CVD[kind].map((row) => { const c = linear(h); return Math.max(0, Math.min(1, row[0] * c[0] + row[1] * c[1] + row[2] * c[2])); }) : linear(h));
const distance = (a, b, kind) => {
  const [x, y] = [oklab(simulate(a, kind)), oklab(simulate(b, kind))];
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
// The colors the pairs are made of, by role; each is the token color-<role>.
const NEEDED = ["bg", "surface", "surface-2", "border", "border-strong", "text", "text-muted", "accent", "accent-hover", "accent-contrast", "success", "warning", "danger", "brand-haze", ...SERIES];
const contrast = {}; // per mode, every pair with its two colors, for --json
const modesSeen = new Set();
for (const { combo, tokens } of Object.values(resolved)) {
  const mode = combo.mode ?? "default";
  if (modesSeen.has(mode)) continue; // density changes no color
  modesSeen.add(mode);
  const v = Object.fromEntries(NEEDED.map((n) => [n, tokens[`color-${n}`] ? hexOf(tokens[`color-${n}`]) : null]));
  const missing = NEEDED.filter((n) => !v[n]);
  if (missing.length) {
    fail(`${mode}: missing or translucent: ${missing.map((n) => `color-${n}`).join(", ")}`);
    continue;
  }
  const scrim = tokens["color-scrim"];
  if (!(scrim?.alpha > 0 && scrim.alpha < 1)) fail(`${mode}: color-scrim must be translucent`);
  const pairs = [];
  // A side of a pair is a role, or the 12% tint of one role over another. --json gives each side as token names.
  const tokenOf = (side) => (typeof side === "string" ? `color-${side}` : { tint: side.tint.map((n) => `color-${n}`) });
  const hexFor = (side) => (typeof side === "string" ? v[side] : tint(v[side.tint[0]], v[side.tint[1]]));
  const add = (name, fg, bg, min) => pairs.push({ name, of: { fg: tokenOf(fg), bg: tokenOf(bg) }, fg: hexFor(fg), bg: hexFor(bg), r: ratio(hexFor(fg), hexFor(bg)), min });
  for (const base of ["bg", "surface"]) {
    add(`text on ${base}`, "text", base, 4.5);
    add(`text-muted on ${base}`, "text-muted", base, 4.5);
    add(`accent (link and focus ring) on ${base}`, "accent", base, 4.5);
    add(`border-strong on ${base}`, "border-strong", base, 3);
    for (const t of ["accent", "success", "warning", "danger"]) add(`${t} on its 12% tint over ${base}`, t, { tint: [t, base] }, 4.5);
    for (const t of ["success", "warning", "danger"]) add(`${t} (text) on ${base}`, t, base, 4.5);
    for (const s of SERIES) add(`${s} (mark) on ${base}`, s, base, 3);
  }
  add("text-muted on surface-2", "text-muted", "surface-2", 4.5);
  for (const base of ["bg", "surface", "surface-2"]) add(`brand-haze on ${base}`, "brand-haze", base, 4.5);
  add("surface vs bg", "surface", "bg", 1.08);
  add("surface-2 vs surface", "surface-2", "surface", 1.08);
  add("border vs bg", "border", "bg", 1.1);
  add("border vs surface", "border", "surface", 1.2);
  add("accent-contrast on accent", "accent-contrast", "accent", 4.5);
  add("accent-contrast on accent-hover", "accent-contrast", "accent-hover", 4.5);
  add("surface on danger", "surface", "danger", 4.5);
  for (const t of ["accent", "success", "warning", "danger"]) {
    const row = { tint: [t, "surface"] };
    add(`text on a ${t} row`, "text", row, 4.5);
    add(`text-muted on a ${t} row`, "text-muted", row, 4.5);
    add(`${t} on a ${t} row`, t, row, 4.5);
  }
  for (const p of pairs.filter((p) => p.r < p.min)) fail(`${mode}: ${p.name} is ${p.r.toFixed(2)}:1, minimum ${p.min}:1`);
  for (let i = 0; i + 1 < SERIES.length; i++) {
    const [a, b] = [v[SERIES[i]], v[SERIES[i + 1]]];
    const cvd = Math.min(distance(a, b, "protan"), distance(a, b, "deutan"));
    if (cvd < 6) fail(`${mode}: color-${SERIES[i]} and color-${SERIES[i + 1]} collapse for color-blind readers (${cvd.toFixed(1)}, minimum 6)`);
    else if (cvd < 8) warn(`${mode}: color-${SERIES[i]} and color-${SERIES[i + 1]} are close for color-blind readers (${cvd.toFixed(1)}, target 8)`);
    if (distance(a, b) < 15) fail(`${mode}: color-${SERIES[i]} and color-${SERIES[i + 1]} are too close (${distance(a, b).toFixed(1)}, minimum 15)`);
  }
  current.ok = (current.ok ?? 0) + pairs.length;
  contrast[mode] = pairs;
}

/* ---------------------------------------------------------------- parity */
section("parity");
const spec = read("STYLES.md");
const lineOf = (text) => spec.slice(0, spec.indexOf(text)).split("\n").length;
const first = Object.values(resolved).find((r) => r.combo.mode === "light" && r.combo.density === "compact") ?? Object.values(resolved)[0];
const dark = Object.values(resolved).find((r) => r.combo.mode === "dark");
const tokenHex = (set, name) => (set?.tokens[name] ? hexOf(set.tokens[name]) : null);
const rows = [...spec.matchAll(/^\| `([\w-]+)`(?: to `color-series-6`)? \|[^|]*\| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \| ((?:`#[0-9a-f]{6}\s?)+[^|]*) \|/gim)];
if (rows.length < 15) fail(`STYLES.md: found only ${rows.length} rows in the color table`);
for (const [row, name, light, darkText] of rows) {
  const hexes = (s) => s.match(/#[0-9a-f]{6}/gi).map((h) => h.toLowerCase());
  const names = name === "color-series-1" ? SERIES.map((s) => `color-${s}`) : [name];
  names.forEach((n, i) => {
    const want = [hexes(light)[i], hexes(darkText)[i]];
    const got = [tokenHex(first, n), tokenHex(dark, n)];
    if (want.join() !== got.join()) fail(`STYLES.md:${lineOf(row)} ${n} is ${want.join(" / ")}, the tokens have ${got.join(" / ")}`);
  });
}
const lua = spec.match(/Deep purple `(#[0-9a-f]{6})`/i);
if (!lua) fail("STYLES.md does not state the wordmark's fallback purple");
else if (tokenHex(first, "color-brand-lua-fallback") !== lua[1].toLowerCase()) fail(`STYLES.md:${lineOf(lua[0])} the fallback purple is ${lua[1]}, color-brand-lua-fallback is ${tokenHex(first, "color-brand-lua-fallback")}`);
const px = (d) => (d ? (d.unit === "rem" ? d.value * 16 : d.value) : NaN);
const steps = [...spec.matchAll(/^\| `size-type-(\w+)` \| (\d+) \/ ([\d.]+) \|/gm)];
if (steps.length !== 5) fail(`STYLES.md: expected 5 type steps, found ${steps.length}`);
for (const [row, step, size, lh] of steps) {
  if (px(first.tokens[`size-type-${step}`]) !== Number(size)) fail(`STYLES.md:${lineOf(row)} size-type-${step} is ${size}, the tokens have ${px(first.tokens[`size-type-${step}`])}`);
  if (first.tokens[`line-height-type-${step}`] !== Number(lh)) fail(`STYLES.md:${lineOf(row)} line-height-type-${step} is ${lh}, the tokens have ${first.tokens[`line-height-type-${step}`]}`);
}
const named = [
  ["size-space", /`size-space`, of (\d+)px/, px],
  ["size-radius-ctl", /`size-radius-ctl` (\d+)/, px],
  ["size-radius-bubble", /`size-radius-bubble` (\d+)/, px],
  ["size-control-h", /`size-control-h`, (\d+)px/, px],
  ["size-target-min", /`size-target-min`, (\d+)px/, px],
  ["size-rail", /`size-rail`, (\d+)px/, px],
  ["duration-fast", /`duration-fast`, (\d+)ms/, (d) => d?.value],
  ["duration-enter", /`duration-enter`, (\d+)ms/, (d) => d?.value],
  ["opacity-disabled", /`opacity-disabled`, (\d+)%/, (n) => Math.round(n * 100)],
  ["opacity-faded", /`opacity-faded`, (\d+)%/, (n) => Math.round(n * 100)],
];
for (const [name, re, as] of named) {
  const m = spec.match(re);
  if (!m) fail(`STYLES.md does not state ${name}`);
  else if (as(first.tokens[name]) !== Number(m[1])) fail(`STYLES.md:${lineOf(m[0])} ${name} is ${m[1]}, the tokens have ${as(first.tokens[name])}`);
}
const roomy = Object.values(resolved).find((r) => r.combo.density === "roomy");
const cards = spec.match(/Compact: [^.]*?(\d+)px cards\. Roomy: [^.]*?(\d+)px cards/);
if (!cards) fail("STYLES.md does not state the card radius per density");
else if (px(first.tokens["size-radius-card"]) !== Number(cards[1]) || px(roomy?.tokens["size-radius-card"]) !== Number(cards[2])) fail(`STYLES.md:${lineOf(cards[0])} size-radius-card is ${cards[1]} and ${cards[2]}, the tokens have ${px(first.tokens["size-radius-card"])} and ${px(roomy?.tokens["size-radius-card"])}`);
// Components and Patterns name a type token, never a bare size beside a weight.
const components = spec.search(/^## \d+\. Components$/m);
if (components < 0) fail("STYLES.md has no Components section");
else for (const m of spec.slice(components).matchAll(/\((?:mono, )?(?:12|13|14|16|18)(?:px)?, (?:400|600|muted)|\bmono at (?:12|13|14|16|18)\b/g)) {
  fail(`STYLES.md:${spec.slice(0, components + m.index).split("\n").length} "${m[0]}" is a bare type size: name the type token`);
}

/* ---------------------------------------------------------------- version */
section("version");
const SEMVER = /^\d+\.\d+\.\d+$/;
const cmp = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};
const version = read("VERSION").trim();
const tokensVersion = JSON.parse(read("tokens.json")).$extensions?.["hazylua.self"]?.version;
const changelog = read("CHANGELOG.md");
const entries = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] - (\S+)\n([\s\S]*?)(?=^## \[|(?![\s\S]))/gm)].map((m) => ({ version: m[1], date: m[2], body: m[3].trim() }));
if (!SEMVER.test(version)) fail(`VERSION is "${version}", not MAJOR.MINOR.PATCH`);
if (tokensVersion !== version) fail(`tokens.json says ${tokensVersion}, VERSION says ${version}`);
if (entries[0]?.version !== version) fail(`the top CHANGELOG entry is ${entries[0]?.version}, VERSION says ${version}`);
const sections = (body) => {
  const parts = body.split(/^### +(.+?)[ \t]*$/m);
  const out = [{ heading: null, text: parts[0].trim() }];
  for (let i = 1; i < parts.length; i += 2) out.push({ heading: parts[i].trim(), text: (parts[i + 1] ?? "").trim() });
  return out;
};
const isBreaking = (s) => /^breaking\b/i.test(s.heading ?? "");
for (const e of entries) for (const s of sections(e.body).filter(isBreaking)) {
  for (const item of s.text.split(/^(?=[-*] )/m).map((t) => t.trim()).filter((t) => /^[-*] /.test(t))) {
    if (!/\bDo:/.test(item)) fail(`CHANGELOG ${e.version}: a Breaking item does not say what to do ("Do: …"): ${item.replace(/\s+/g, " ").slice(0, 80)}`);
  }
}
const args = process.argv.slice(2);
const asJson = args.includes("--json");
const app = asJson ? undefined : args.find((a) => !a.startsWith("--"));
if (!app) {
  try {
    const tag = `v${version}`;
    const tags = execFileSync("git", ["tag", "--list", tag], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (!tags.split(/\r?\n/).includes(tag)) warn(`git tag ${tag} does not exist yet: tag the release commit`);
  } catch {
    warn("could not list git tags");
  }
}

/* ---------------------------------------------------------------- report */
if (asJson) {
  // value is resolved; alias names the token it follows, when it follows one; file is where an edit would go.
  const tokensOut = ({ tokens, defs, from }) => Object.fromEntries(Object.entries(tokens).map(([name, value]) => [name, { type: defs[name].$type, description: defs[name].$description, value, alias: isAlias(defs[name].$value) ? aliasName(defs[name].$value) : undefined, file: from[name] }]));
  const out = {
    name: resolver.name,
    description: resolver.description,
    version,
    modifiers: Object.fromEntries(Object.entries(resolver.modifiers ?? {}).map(([name, m]) => [name, { description: m.description, default: m.default, contexts: Object.keys(m.contexts ?? {}) }])),
    combinations: Object.values(resolved).map((r) => ({ combo: r.combo, tokens: tokensOut(r) })),
    contrast,
    results,
  };
  process.stdout.write(JSON.stringify(out) + "\n");
  process.exitCode = results.some((r) => r.fails.length) ? 1 : 0;
} else {
  let failed = 0;
  for (const r of results) {
    console.log(`${r.fails.length ? "FAIL" : "ok  "} ${r.name}`);
    for (const f of r.fails) console.log(`  FAIL ${f}`);
    for (const w of r.warns) console.log(`  WARN ${w}`);
    failed += r.fails.length;
  }
  console.log(failed ? `\n${failed} problem(s).` : `\nAll checks passed: ${Object.keys(resolved).length} mode and density combinations, design system ${version}.`);

  /* ---------------------------------------------------------------- an app's update */
  if (app) {
    const file = join(resolve(app), "DESIGN_SYSTEM_VERSION");
    if (!existsSync(file)) {
      console.log(`\nNO RECORD ${file} does not exist. Audit the app against the current design system, then create the file containing: ${version}`);
      process.exit(2);
    }
    const recorded = readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
    if (!SEMVER.test(recorded ?? "")) {
      console.log(`\nFAIL ${file} must hold one MAJOR.MINOR.PATCH line, found "${recorded}"`);
      process.exit(1);
    }
    if (cmp(recorded, version) === 0) console.log(`\nThe app follows ${recorded}, the current version.`);
    else if (cmp(recorded, version) > 0) {
      console.log(`\nFAIL the app records ${recorded}, newer than this design system (${version}).`);
      failed++;
    } else {
      const newer = entries.filter((e) => cmp(e.version, recorded) > 0).sort((a, b) => cmp(a.version, b.version));
      console.log(`\nThe app follows ${recorded}; the design system is ${version}. Entries to apply, oldest first, Breaking first in each:`);
      for (const e of newer) {
        const [preamble, ...rest] = sections(e.body);
        const ordered = [preamble, ...rest.filter(isBreaking), ...rest.filter((s) => !isBreaking(s))].filter((s) => s.heading || s.text);
        console.log(`\n## ${e.version} (${e.date})\n${ordered.map((s) => (s.heading ? `### ${s.heading}\n\n${s.text}` : s.text)).join("\n\n")}`);
      }
      console.log(`\nWhen every Breaking item is applied, write ${version} into ${file}.`);
      failed++;
    }
  }
  process.exit(failed ? 1 : 0);
}
