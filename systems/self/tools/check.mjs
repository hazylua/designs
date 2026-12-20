// Checks the design system. Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
// It checks the system in the folder it sits in, wherever it is run from.
//
//   node systems/self/tools/check.mjs                 checks everything below and exits 1 if anything fails
//   node systems/self/tools/check.mjs <app-folder>    also reads <app-folder>/DESIGN_SYSTEM_VERSION and prints every CHANGELOG entry newer than it
//   node systems/self/tools/check.mjs --json          prints the resolved tokens (with each one's file and alias), the contrast pairs
//                                                     (with the tokens each side is made of), every component resolved in each
//                                                     variant, size and state, and the results as JSON, which
//                                                     tools/preview.mjs at the repository's root draws as a page
//
//   tokens     tokens.resolver.json and every file it names: W3C Design Tokens format 2025.10, each value the right shape for its
//              $type, every alias resolving in every mode and density, and the mode and density files declaring the same tokens;
//              the space rule in tokens.json readable, and every size-space-<role> token a step of it
//   contrast   the contrast pairs and series separation STYLES.md asks for, in each mode
//   components each file in components/ against components.schema.json; every token it names exists with the right type;
//              an axis chosen per repeated part styles only that part;
//              every variant, size and state resolves to a complete look; what an axis keeps stays equal; spacing is on
//              the space scale; every text and icon color it puts on a fill or a ground meets its contrast minimum; and
//              every glyph it, a pattern or an interface names is in icons/catalog.json, which has the shape icons.mjs reads
//   parity     the values STYLES.md states (color table, type table, named sizes) equal the tokens; no bare type size in Components
//   palettes   palettes.json against palettes.schema.json, and each role it names is a color token that is an alias to
//              color-palette-<palette>-<tone> in each mode, as palettes.json says (the values themselves are the palette
//              generator's to check: tools/palette-generator's tests regenerate them)
//   rules      rules.json against rules.schema.json; every check it names exists; every quote is in STYLES.md; every axiom and
//              principle has a rule, and every SHOULD and MAY in STYLES.md lies in the quote of a rule of that level
//   composition each file in patterns/ against patterns.schema.json and each examples/*.interface.json against
//              interface.schema.json; every slot accepts only components and patterns that exist; a pattern's parts, looks
//              (surfaces and spacing only), states, relations and rules name what exists; on each ground a pattern lists,
//              its colors meet their minimums and the components it holds lie on a ground they list; everything placed in a slot,
//              in a component's or pattern's example or in an interface, is accepted there, with every required slot
//              of an interface filled; an interface departs only from SHOULD rules, each with a reason, and says why for
//              each requirement it leaves unsupported
//   resolution each examples/*.interface.json resolved by tools/resolve.mjs in every mode and density: every item on a
//              ground it lists, every token resolving, every color it draws meeting its minimum on what lies under it;
//              and examples/<name>.resolved.json, against resolved.schema.json, equal to what the resolver writes now
//   manifest   manifest.json against manifest.schema.json, and equal to what tools/manifest.mjs writes now
//   implementations  each folder in impl/ is what its tools/generate.mjs writes from the definition now, with every
//              font file it names
//   version    VERSION, the version in tokens.json and the top CHANGELOG entry agree; every Breaking item says what to do ("Do: …");
//              warns when the release tag, v<version>, does not exist yet
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { definitionFiles } from "./definitions.mjs";
import { catalogProblems, loadCatalog } from "./icons.mjs";
import { manifestText } from "./manifest.mjs";
import { format, groundOf, lookOf, MINIMUM, mixHex, ratio, resolveInterface } from "./resolve.mjs";
import { agrees, asStated, contexts, statements } from "./stated-values.mjs";
import { namedSpaceProblems, spaceRule, spaceScale } from "./space.mjs";
import { trackingSteps } from "./tracking.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// The checks this file runs, by the names rules.json gives in `verified.checks`.
const CHECKS = {
  "tokens.format": "every token file is in the W3C Design Tokens format, each value the right shape for its $type",
  "tokens.resolve": "the resolver's files combine, every alias resolves in every mode and density, and a modifier's contexts declare the same tokens",
  "tokens.shadows": "no shadow token has a blur",
  "tokens.type-minimum": "no type step is under 12px, except the overline at 11px",
  "tokens.space": "the space rule in tokens.json lists multiples of size-space, and each size-space-<role> token is one of those used between components",
  "contrast.pairs": "the contrast pairs STYLES.md asks for, in each mode",
  "contrast.series": "neighboring chart series stay apart, also for color-blind readers",
  "contrast.room": "opacity-room is at least the floor that keeps color-text and color-text-muted at 4.5:1 on the Room's glass over any content beneath",
  "composition.surfaces": "a surface is declared only on a pattern's box or slot and on a floating layer's root, and a Room's fill is color-room or transparent",
  "components.schema": "each component file has the shape components.schema.json gives, and names only tokens, parts, states and components that exist",
  "components.resolve": "every choice, state, condition and ground of a component resolves to a complete look",
  "components.keeps": "what an axis keeps is equal across its values",
  "components.spacing": "a component's spacing is on the space scale",
  "components.weights": "a state never changes a weight, and 600 is never set above size-type-title",
  "components.case": "capitals only at size-type-overline, and size-type-overline only in capitals",
  "components.brand": "only the navigation item, the tab, the panel, the prompt and a sign-in prompt's command mark name color-brand",
  "components.proximity": "a frame's padding is at least the gap it holds",
  "components.rounding": "in every example, a framed component placed against a rounded frame's edge is not rounded itself",
  "components.head-line": "the line under a component's or pattern's head is the hairline between its items: 1 wide in color-border, in every look and state",
  "components.placement": "a part sharing a row grows rather than fills, and layers are placed where they can be",
  "components.contrast": "every text, icon and line of a component meets its contrast minimum on what lies under it",
  "components.icons": "every glyph a component, pattern or interface names is in icons/catalog.json",
  "parity.values": "the values STYLES.md states equal the tokens",
  "parity.type-names": "Components and Patterns name a type token, never a bare size",
  "palettes.data": "palettes.json has the shape palettes.schema.json gives, and every color role points at the palette tone it names",
  "rules.data": "rules.json has the shape rules.schema.json gives and matches STYLES.md",
  "composition.slots": "every slot accepts only components and patterns that exist, and everything placed in one is accepted there",
  "composition.relations": "every relation joins parts that exist, and none labels itself or returns focus to itself",
  "patterns.schema": "each pattern file has the shape patterns.schema.json gives, and its looks only lay out parts on surfaces",
  "interfaces.structure": "each interface is written against the current version, and its tree places only accepted items, with every required slot filled",
  "patterns.contrast": "on each ground a pattern lists, its text, slots, icons and lines meet their minimums, and each component it holds lies on a ground it lists",
  "interfaces.contract": "an interface departs only from SHOULD rules that exist, each with a reason, and gives a reason for each requirement it leaves unsupported",
  "resolution.grounds": "every item of a resolved interface lies on a ground it lists",
  "resolution.contrast": "every text, icon and line a resolved interface draws, and each slot of plain text, meets its minimum on what lies under it, in every mode and density",
  "resolution.current": "each interface's committed resolved specification has the shape resolved.schema.json gives and is what the resolver writes now",
  "manifest.current": "manifest.json has the shape manifest.schema.json gives and is what tools/manifest.mjs writes now",
  "impl.current": "each implementation in impl/ is what its generator writes from the definition now, with every font file it names",
  "version.agree": "VERSION, tokens.json and the top CHANGELOG entry agree, and every Breaking item says what to do",
};
// Imported (by tools/resolve.mjs), it only loads and checks; run, it reports and exits.
const isMain = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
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

// STYLES.md, Depth: shadows have no blur. Type: 12px is the minimum, and 11px for the overline, which is set only in
// capitals.
for (const [label, { tokens, defs }] of Object.entries(resolved)) {
  for (const [name, def] of Object.entries(defs)) {
    if (def.$type === "shadow" && tokens[name]?.blur && tokens[name].blur.value !== 0) fail(`${label}: ${name} has a blur of ${tokens[name].blur.value}${tokens[name].blur.unit}; shadows have none`);
    const min = name === "size-type-overline" ? 11 : 12;
    if (/^size-type-/.test(name) && tokens[name] && (tokens[name].unit === "rem" ? tokens[name].value * 16 : tokens[name].value) < min) fail(`${label}: ${name} is under ${min}px, the minimum`);
  }
}

// STYLES.md, Space and shape: the space rule is readable, and a named space is a step of the scale.
{
  const tokens = JSON.parse(read("tokens.json"));
  const rule = spaceRule(tokens);
  for (const p of rule.problems) fail(p);
  if (!rule.problems.length) for (const p of namedSpaceProblems(tokens, rule)) fail(p);
}

/* ---------------------------------------------------------------- contrast */
section("contrast");
const hexOf = (c) => (c && c.alpha === undefined ? "#" + c.components.map(hex2).join("") : null); // only opaque colors have a contrast ratio
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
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
const NEEDED = ["bg", "surface", "surface-2", "border", "border-strong", "text", "text-muted", "accent", "accent-hover", "accent-fill", "accent-fill-hover", "accent-contrast", "success", "warning", "danger", "brand-haze", ...SERIES];
const contrast = {}; // per mode, every pair with its two colors, for --json
const roomFloor = {}; // per mode, the least opacity-room the glass may have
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
  add("accent-contrast on accent-fill", "accent-contrast", "accent-fill", 4.5);
  add("accent-contrast on accent-fill-hover", "accent-contrast", "accent-fill-hover", 4.5);
  add("accent-fill (a filled control) on surface", "accent-fill", "surface", 3);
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
  // A series is identity: it never reads as the action, the brand or a state (series-distinguishable).
  for (const s of SERIES) {
    for (const [other, min] of [["accent-fill", 15], ["brand", 10], ["success", 10], ["warning", 10], ["danger", 10]]) {
      const o = other === "brand" ? (tokens["color-brand"] ? hexOf(tokens["color-brand"]) : null) : v[other];
      if (o && distance(v[s], o) < min) fail(`${mode}: color-${s} is too close to color-${other} (${distance(v[s], o).toFixed(1)}, minimum ${min})`);
    }
  }
  // The Room's glass: color-room at opacity-room over whatever scrolls beneath. The worst content beneath is text
  // itself, so the floor is the least opacity at which text and muted text on the glass laid over color-text keep 4.5:1.
  const room = tokens["color-room"] ? hexOf(tokens["color-room"]) : null;
  const opacity = tokens["opacity-room"];
  if (!room || typeof opacity !== "number") fail(`${mode}: color-room and opacity-room are needed for the Room's glass`);
  else {
    const glass = (o) => mixHex(v.text, room, o);
    const holds = (o) => ratio(v.text, glass(o)) >= 4.5 && ratio(v["text-muted"], glass(o)) >= 4.5;
    let floor = 1;
    for (let o = 0.5; o <= 1.0001; o += 0.01) if (holds(o)) { floor = Math.round(o * 100) / 100; break; }
    const worst = glass(opacity);
    pairs.push({ name: "text-muted on the Room's glass over text", of: { fg: "color-text-muted", bg: "color-room" }, fg: v["text-muted"], bg: worst, r: ratio(v["text-muted"], worst), min: 4.5 });
    if (opacity < floor) fail(`${mode}: opacity-room is ${opacity}, under the floor ${floor} that keeps text on the Room's glass at 4.5:1 over text beneath`);
    roomFloor[mode] = floor;
  }
  current.ok = (current.ok ?? 0) + pairs.length;
  contrast[mode] = pairs;
}

/* ---------------------------------------------------------------- components */
// Each file in components/ is one component as data, in the shape components.schema.json gives: its parts, its look
// as values and token references, its variants, sizes and states, its role and keys. The check validates it against
// the schema, resolves every variant, size and state as the schema says, and measures the colors each one puts together.
section("components");
const componentDefs = definitionFiles(root, "components");
const componentFiles = componentDefs.map((d) => `${d.name}.json`);
const componentFileOf = Object.fromEntries(componentDefs.map((d) => [`${d.name}.json`, d.file]));
const defaultContexts = Object.fromEntries(Object.entries(resolver.modifiers ?? {}).map(([name, m]) => [name, m.default]));
const atRest = Object.values(resolved).find((r) => Object.entries(defaultContexts).every(([k, v]) => r.combo[k] === v)) ?? Object.values(resolved)[0];
const componentsOut = [];
let componentSchema = null;
// Every schema in schemas/, by file name, so one can refer to another's definitions.
const schemas = {};
for (const f of existsSync(join(root, "schemas")) ? readdirSync(join(root, "schemas")).filter((x) => x.endsWith(".schema.json")) : []) {
  try {
    schemas[f] = JSON.parse(read(`schemas/${f}`));
  } catch (e) {
    fail(`schemas/${f}: ${e.message}`);
  }
}
if (componentFiles.length) {
  componentSchema = schemas["components.schema.json"] ?? null;
  if (!componentSchema) fail("schemas/components.schema.json is missing");
}

// The part of JSON Schema 2020-12 the component schema uses, and one keyword of its own: x-token-type, the $type a
// referenced token must have. Errors name the path that failed.
const jsonType = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v === "number" ? (Number.isInteger(v) ? "integer" : "number") : typeof v);
function validate(s, v, path, errs = [], tokens = true, schema = componentSchema) {
  if (s === undefined || s === true) return errs;
  if (s === false) return errs.push(`${path}: not allowed here`), errs;
  if (s.$ref) {
    // A reference into another schema of the system, "components.schema.json#/$defs/part", is read from that schema.
    const [file, pointer] = s.$ref.split("#");
    const target = file ? schemas[file] : schema;
    validate(target.$defs[pointer.replace("/$defs/", "")], v, path, errs, tokens, target);
  }
  const t = jsonType(v);
  if (s.type && s.type !== t && !(s.type === "number" && t === "integer")) return errs.push(`${path}: ${JSON.stringify(v)} is not ${s.type === "object" || s.type === "array" || s.type === "integer" ? "an " : "a "}${s.type}`), errs;
  if (s.enum && !s.enum.includes(v)) errs.push(`${path}: ${JSON.stringify(v)} is not one of ${s.enum.map((e) => JSON.stringify(e)).join(", ")}`);
  if ("const" in s && v !== s.const) errs.push(`${path}: ${JSON.stringify(v)} is not ${JSON.stringify(s.const)}`);
  if (t === "string" && s.pattern && !new RegExp(s.pattern).test(v)) errs.push(`${path}: "${v}" does not match ${s.pattern}`);
  if (t === "number" || t === "integer") {
    if (s.minimum !== undefined && v < s.minimum) errs.push(`${path}: ${v} is below ${s.minimum}`);
    if (s.maximum !== undefined && v > s.maximum) errs.push(`${path}: ${v} is above ${s.maximum}`);
    if (s.exclusiveMinimum !== undefined && v <= s.exclusiveMinimum) errs.push(`${path}: ${v} must be above ${s.exclusiveMinimum}`);
    if (s.exclusiveMaximum !== undefined && v >= s.exclusiveMaximum) errs.push(`${path}: ${v} must be below ${s.exclusiveMaximum}`);
  }
  if (tokens && t === "string" && s["x-token-type"] && /^\{[^{}]+\}$/.test(v)) {
    const def = atRest?.defs[v.slice(1, -1)];
    if (!def) errs.push(`${path}: ${v} is not a token`);
    else if (def.$type !== s["x-token-type"]) errs.push(`${path}: ${v} is a ${def.$type}, not a ${s["x-token-type"]}`);
  }
  if (t === "array") {
    if (s.minItems !== undefined && v.length < s.minItems) errs.push(`${path}: needs at least ${s.minItems} item(s)`);
    const prefix = s.prefixItems ?? [];
    v.forEach((item, i) => validate(i < prefix.length ? prefix[i] : s.items, item, `${path}[${i}]`, errs, tokens, schema));
  }
  if (t === "object") {
    for (const k of s.required ?? []) if (!(k in v)) errs.push(`${path}: "${k}" is missing`);
    for (const [k, item] of Object.entries(v)) {
      if (s.propertyNames) validate(s.propertyNames, k, `${path} key "${k}"`, errs, tokens, schema);
      if (s.properties && k in s.properties) validate(s.properties[k], item, `${path}.${k}`, errs, tokens, schema);
      else if (s.additionalProperties === false) errs.push(`${path}.${k}: no such property`);
      else validate(s.additionalProperties, item, `${path}.${k}`, errs, tokens, schema);
    }
  }
  if (s.anyOf) {
    // The first form the value has the shape of decides, so a misspelled token is reported as one.
    const fits = s.anyOf.find((sub) => !validate(sub, v, path, [], false, schema).length);
    if (fits) validate(fits, v, path, errs, tokens, schema);
    else {
      // Only forms of the value's own type compete, so an object is never told it is not a string.
      const sameType = s.anyOf.filter((sub) => !sub.type || sub.type === t);
      const tries = (sameType.length ? sameType : s.anyOf).map((sub) => validate(sub, v, path, [], tokens, schema));
      // An object is told what is wrong in the form it is closest to; a plain value is told what it may be.
      if (t !== "object" && s.title) errs.push(`${path}: ${JSON.stringify(v)} is not ${s.title}`);
      else errs.push(...tries.reduce((a, b) => (b.length < a.length ? b : a)));
    }
  }
  return errs;
}

const refOf = (v) => (typeof v === "string" && /^\{[^{}]+\}$/.test(v) ? v.slice(1, -1) : null);
// STYLES.md, Space and shape: the multiples of size-space the space rule in tokens.json lists, `inside` included.
const SPACE = spaceScale(spaceRule(JSON.parse(read("tokens.json"))));
// The distances between components: the space rule's `between` multiples, in px.
const BETWEEN = (({ between, unit }) => between.map((m) => m * unit))(spaceRule(JSON.parse(read("tokens.json"))));
// STYLES.md, Brand: the components that may name color-brand.
const BRAND_PLACES = ["nav-item", "tab", "view-tab", "panel", "tab-bar-item", "prompt"];
const SPACE_PROPS = ["gap", "padding-block", "padding-inline", "padding-block-start", "padding-block-end", "padding-inline-start", "padding-inline-end"];

// A relation joins two parts, or a part and the whole (`self`) or what opened it (`opener`); returns-focus-to has a
// place to send focus, so it never points at `self`, and a part does not label or describe itself.
function relationProblems(relations, parts) {
  const out = [];
  const end = (x) => x === "self" || x === "opener" || parts[x];
  for (const [i, r] of (relations ?? []).entries()) {
    const n = `relation ${i + 1} (${r.from} ${r.verb} ${r.to})`;
    if (!end(r.from)) out.push(`${n}: "${r.from}" is not a part`);
    if (!end(r.to)) out.push(`${n}: "${r.to}" is not a part`);
    if (r.from === "opener") out.push(`${n}: starts from the opener, which lies outside it`);
    if (r.verb === "returns-focus-to" && r.to === "self") out.push(`${n}: returns focus to itself`);
    if (["labels", "describes"].includes(r.verb) && (r.from === r.to || r.from === "self")) out.push(`${n}: names itself`);
  }
  return out;
}

// First every file is read and checked against the schema, so a part can name another component.
const loaded = [];
for (const name of componentFiles) {
  const where = componentFileOf[name];
  let c;
  try {
    c = JSON.parse(read(where));
  } catch (e) {
    fail(`${where}: not valid JSON (${e.message})`);
    continue;
  }
  if (!componentSchema) continue;
  const shape = validate(componentSchema, c, where);
  if (shape.length) {
    for (const e of shape) fail(e);
    continue;
  }
  loaded.push({ name, where, c });
}
const byName = new Map(loaded.map(({ c }) => [c.name, c]));
// A component may hold another, never itself, however far down.
const holds = (c) => c.anatomy.filter((p) => p.type === "component").map((p) => p.component);
for (const { where, c } of loaded) {
  const seen = [];
  const walk = (n) => {
    if (seen.includes(n)) return n === c.name;
    seen.push(n);
    return holds(byName.get(n) ?? { anatomy: [] }).some(walk);
  };
  if (holds(c).some(walk)) fail(`${where}: holds itself through its component parts`);
}

for (const { name, where, c } of loaded) {
  const before = current.fails.length;
  const problem = (m) => fail(`${where}: ${m}`);
  if (c.name !== name.replace(/\.json$/, "")) problem(`its name is "${c.name}", its file ${name}`);
  const inputs = c.inputs ?? {};
  const axisNames = c.axes.map((ax) => ax.axis);

  // Parts: one root, each in an earlier box, the name from a text part; a component part names a component and its choices.
  const parts = {};
  const held = {}; // a component part to the component it holds
  for (const p of c.anatomy) {
    if (parts[p.part]) problem(`two parts are named ${p.part}`);
    if (p.in && parts[p.in]?.type !== "box") problem(`part ${p.part} is in "${p.in}", which is not an earlier box part`);
    if (p.type === "component") {
      const other = byName.get(p.component);
      if (!other) problem(`part ${p.part} holds "${p.component}", which is not a component`);
      else for (const [axis, value] of Object.entries(p.picks ?? {})) {
        const ax = other.axes.find((x) => x.axis === axis);
        if (!ax) problem(`part ${p.part} chooses ${axis}, which ${p.component} has no axis for`);
        else if (!ax.values[value]) problem(`part ${p.part} chooses ${axis} ${value}, which ${p.component} does not have`);
      }
    } else if (p.component || p.picks) problem(`part ${p.part} names a component, but is a ${p.type}`);
    if (p.type === "slot" && !p.accepts) problem(`slot ${p.part} does not say what it accepts`);
    if (p.type !== "slot" && (p.accepts || p.max !== undefined)) problem(`part ${p.part} says what it accepts, but only a slot does`);
    for (const n of p.accepts?.components ?? []) if (!componentFiles.includes(`${n}.json`)) problem(`slot ${p.part} accepts "${n}", which is not a component`);
    if (p.repeat && inputs[p.repeat]?.type !== "list") problem(`part ${p.part} repeats per "${p.repeat}", which is not a list input`);
    for (const m of (p.content ?? "").matchAll(/\{([a-z][a-z0-9-]*)\}/g)) if (!inputs[m[1]]) problem(`part ${p.part} shows {${m[1]}}, which is not an input`);
    if (p.type === "component" && byName.get(p.component)) held[p.part] = byName.get(p.component);
    parts[p.part] = p;
  }
  const roots = c.anatomy.filter((p) => !p.in);
  if (roots.length !== 1) problem(`${roots.length} parts have no "in"; exactly one, the root, has none`);
  for (const e of relationProblems(c.relations, parts)) problem(e);
  const roles = [c.semantics, ...c.axes.flatMap((ax) => Object.values(ax.values).map((v) => v.semantics ?? {}))].flatMap((sem) => Object.values(sem).map((u) => u.role));
  if (c["name-from"] === undefined) {
    if (roles.some((r) => r !== "none")) problem("has no name-from, but a role that needs a name");
  } else if (c["name-from"] !== "context" && parts[c["name-from"]]?.type !== "text") problem(`name-from is "${c["name-from"]}", which is not a text part`);
  for (const [n, input] of Object.entries(inputs)) if (input.type === "enum" && !input.values?.length) problem(`input ${n} is an enum with no values`);
  for (const [id, text] of Object.entries(c.messages ?? {})) for (const m of text.matchAll(/{([a-z][a-z0-9-]*)}/g)) if (!inputs[m[1]]) problem(`message ${id} names {${m[1]}}, which is not an input`);

  // States and axes name only what exists.
  const stateNames = c.states.map((s) => s.state);
  if (new Set(stateNames).size !== stateNames.length) problem("two states share a name");
  for (const s of c.states) {
    if (s.as && !(stateNames.indexOf(s.as) >= 0 && stateNames.indexOf(s.as) < stateNames.indexOf(s.state))) problem(`state ${s.state} takes the look of "${s.as}", which is not an earlier state`);
    for (const x of s.suppresses ?? []) if (!stateNames.includes(x)) problem(`state ${s.state} suppresses "${x}", which is not a state`);
    if (s.on && !parts[s.on]) problem(`state ${s.state} is on "${s.on}", which is not a part`);
    if (s.on && s.trigger === "declared") problem(`state ${s.state} is declared, so it is on the whole component, not on ${s.on}`);
    for (const use of typeof s.exposes === "object" ? Object.keys(s.exposes) : []) if (!c.semantics[use]) problem(`state ${s.state} exposes something for "${use}", which semantics does not define`);
  }
  if (new Set(axisNames).size !== axisNames.length) problem("two axes share a name");
  for (const ax of c.axes) {
    if (!ax.values[ax.default]) problem(`axis ${ax.axis} defaults to "${ax.default}", which is not one of its values`);
    if (inputs[ax.axis]) problem(`${ax.axis} is both an axis and an input`);
    for (const [part, props] of Object.entries(ax.keeps ?? {})) {
      const allowed = componentSchema.$defs[`${parts[part]?.type}Style`]?.properties ?? {};
      if (!parts[part]) problem(`axis ${ax.axis} keeps properties of "${part}", which is not a part`);
      else for (const prop of props) if (!allowed[prop]) problem(`axis ${ax.axis} keeps ${part} ${prop}, which a ${parts[part].type} does not have`);
    }
    // An axis chosen per repetition styles only the repeated part and what lies inside it, since each repetition
    // takes its own value and the rest of the component has one look.
    if (ax.per) {
      if (!parts[ax.per]?.repeat) problem(`axis ${ax.axis} is chosen per "${ax.per}", which is not a repeated part`);
      const within = (part) => part === ax.per || (parts[part]?.in ? within(parts[part].in) : false);
      for (const [v, value] of Object.entries(ax.values)) {
        const styled = [value.look, ...Object.values(value.states ?? {}), ...Object.values(value["on-ground"] ?? {}).flatMap((g) => [g.look, ...Object.values(g.states ?? {})])].flatMap((look) => Object.keys(look ?? {}));
        for (const part of new Set(styled)) if (!within(part)) problem(`${ax.axis} ${v} styles ${part}, outside the ${ax.per} it is chosen per`);
        if (value.requires?.length || value.vars) problem(`${ax.axis} ${v} is chosen per ${ax.per}, so it can neither require parts nor set vars`);
      }
      if (c.derive?.some((rule) => rule.axis === ax.axis)) problem(`axis ${ax.axis} is chosen per ${ax.per}, so no derive rule sets it`);
    }
    for (const [v, value] of Object.entries(ax.values)) {
      for (const r of value.requires ?? []) if (!parts[r]?.optional) problem(`${ax.axis} ${v} requires "${r}", which is not an optional part`);
      for (const s of Object.keys(value.states ?? {})) if (!stateNames.includes(s)) problem(`${ax.axis} ${v} has a look for "${s}", which is not a state`);
      for (const [g, onGround] of Object.entries(value["on-ground"] ?? {})) {
        if (!c.grounds.includes(g)) problem(`${ax.axis} ${v} has a look on ${g}, which is not one of its grounds`);
        for (const s of Object.keys(onGround.states ?? {})) if (!stateNames.includes(s)) problem(`${ax.axis} ${v} on ${g} has a look for "${s}", which is not a state`);
      }
    }
  }
  // Derived axes: an axis that exists, a value it has, and a condition on axes and inputs that exist.
  const holdsWhen = (when, picks, given) =>
    Object.entries(when).every(([k, want]) => {
      if (axisNames.includes(k)) return picks[k] === want;
      const v = given[k] ?? inputs[k]?.default;
      if (want && typeof want === "object") return typeof v === "number" && (want.min === undefined || v >= want.min) && (want.below === undefined || v < want.below);
      return v === want;
    });
  for (const [i, rule] of (c.derive ?? []).entries()) {
    const ax = c.axes.find((x) => x.axis === rule.axis);
    if (!ax) problem(`derive rule ${i + 1} sets ${rule.axis}, which is not an axis`);
    else if (!ax.values[rule.value]) problem(`derive rule ${i + 1} sets ${rule.axis} to ${rule.value}, which it does not have`);
    for (const [k, want] of Object.entries(rule.when)) {
      const kx = c.axes.find((x) => x.axis === k);
      if (kx) {
        if (typeof want !== "string" || !kx.values[want]) problem(`derive rule ${i + 1} asks ${k} to be ${JSON.stringify(want)}, which it cannot be`);
      } else if (!inputs[k]) problem(`derive rule ${i + 1} reads ${k}, which is neither an axis nor an input`);
      else if (want && typeof want === "object" && !["number", "integer"].includes(inputs[k].type)) problem(`derive rule ${i + 1} gives ${k} a range, but it is not a number`);
    }
  }
  const derived = (picks, given = {}) => {
    const out = { ...picks };
    const set = new Set();
    for (const rule of c.derive ?? []) if (!set.has(rule.axis) && holdsWhen(rule.when, out, given)) {
      out[rule.axis] = rule.value;
      set.add(rule.axis);
    }
    return out;
  };
  const conditionNames = (c.conditions ?? []).map((x) => x.condition);
  if (new Set(conditionNames).size !== conditionNames.length) problem("two conditions share a name");
  for (const ex of c.examples ?? []) {
    for (const [axis, v] of Object.entries(ex.picks ?? {})) if (!c.axes.find((x) => x.axis === axis)?.values[v]) problem(`example "${ex.example}" chooses ${axis} ${v}, which does not exist`);
    for (const k of Object.keys(ex.inputs ?? {})) if (!inputs[k]) problem(`example "${ex.example}" gives ${k}, which is not an input`);
    for (const p of ex.show ?? []) if (!parts[p]?.optional) problem(`example "${ex.example}" shows ${p}, which is not an optional part`);
    for (const p of Object.keys(ex.text ?? {})) {
      if (!["text", "slot", "component"].includes(parts[p]?.type)) problem(`example "${ex.example}" gives words to ${p}, which is neither a text part, a slot nor a held component`);
      else if (parts[p].type === "slot" && !parts[p].accepts?.text) problem(`example "${ex.example}" gives words to slot ${p}, which does not accept text`);
    }
    if (ex.state && !stateNames.includes(ex.state)) problem(`example "${ex.example}" is in ${ex.state}, which is not a state`);
    for (const p of Object.keys(ex.holds ?? {})) if (parts[p]?.type !== "component" || parts[p].repeat) problem(`example "${ex.example}" holds ${p}, which is not a held component that appears once`);
    // An item of a list a box repeats over names, for that item, an axis that repeats with a part over the same list, an
    // input or a part.
    for (const [k, list] of Object.entries(ex.inputs ?? {})) {
      if (!Array.isArray(list)) continue;
      for (const x of Object.values(parts).filter((x) => x.repeat === k && x.type === "box"))
        for (const item of list.filter((i) => typeof i === "object" && i !== null))
          for (const key of Object.keys(item))
            if (!c.axes.some((a) => a.axis === key && a.per && parts[a.per]?.repeat === k) && !inputs[key] && !parts[key]) problem(`example "${ex.example}": an item of ${k} gives ${key}, which is no axis of ${x.part}, input or part`);
    }
  }

  // Every look styles real parts with the properties of their type, and spaces on the scale.
  const looks = [
    ["base", c.base],
    ...c.axes.flatMap((ax) =>
      Object.entries(ax.values).flatMap(([v, value]) => [
        [`${ax.axis} ${v}`, value.look],
        ...Object.entries(value.states ?? {}).map(([s, look]) => [`${ax.axis} ${v} when ${s}`, look]),
        ...Object.entries(value["on-ground"] ?? {}).flatMap(([g, on]) => [[`${ax.axis} ${v} on ${g}`, on.look], ...Object.entries(on.states ?? {}).map(([s, look]) => [`${ax.axis} ${v} on ${g} when ${s}`, look])]),
      ]),
    ),
    ...(c.conditions ?? []).map((x) => [`condition ${x.condition}`, x.look]),
    ...c.states.map((s) => [`state ${s.state}`, s.look]),
  ];
  for (const [label, look] of looks) {
    for (const [part, style] of Object.entries(look ?? {})) {
      if (!parts[part]) {
        problem(`${label} styles "${part}", which is not a part`);
        continue;
      }
      for (const e of validate({ $ref: `#/$defs/${parts[part].type}Style` }, style, `${label}, ${part}`)) problem(e);
      for (const prop of SPACE_PROPS) if (typeof style[prop] === "number" && !SPACE.includes(style[prop])) problem(`${label}, ${part}: ${prop} ${style[prop]} is not on the space scale (${SPACE.join(", ")})`);
      const said = String(style.content ?? "").match(/^message:(.+)$/)?.[1];
      if (said && !(c.messages ?? {})[said]) problem(`${label}, ${part} says message ${said}, which messages does not hold`);
      for (const m of String(style.content ?? "").matchAll(/\{([a-z][a-z0-9-]*)\}/g)) if (!inputs[m[1]]) problem(`${label}, ${part} shows {${m[1]}}, which is not an input`);
      if (style.state && held[part] && !held[part].states.some((x) => x.state === style.state)) problem(`${label}, ${part} is in ${style.state}, which ${parts[part].component} does not have`);
      for (const side of ["inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end"]) if (style[side]?.along && inputs[style[side].along]?.type !== "number") problem(`${label}, ${part}: ${side} follows ${style[side].along}, which is not a number input`);
      if (style.picks && held[part]) for (const [axis, v] of Object.entries(style.picks)) if (!held[part].axes.find((x) => x.axis === axis)?.values[v]) problem(`${label}, ${part} chooses ${axis} ${v}, which ${parts[part].component} does not have`);
      if (style.show && held[part]) for (const x of style.show) if (!held[part].anatomy.find((p) => p.part === x)?.optional) problem(`${label}, ${part} shows ${x}, which is not an optional part of ${parts[part].component}`);
      if (style.size === "{size-type-overline}" && style.case !== "upper") problem(`${label}, ${part}: size-type-overline is set only in capitals, for wayfinding`);
      if (style.case === "upper" && style.size !== undefined && style.size !== "{size-type-overline}" && style.size !== "inherit") problem(`${label}, ${part}: capitals are for wayfinding, at size-type-overline; a label that names a value is in sentence case`);
    }
  }
  // STYLES.md, Type: weight follows the role, never the state, so choosing never changes a width; 600 is for a title at
  // size-type-title or under, where size alone cannot lead.
  const LARGE = ["{size-type-headline}", "{size-type-display}"];
  for (const [label, look] of looks) {
    for (const [part, style] of Object.entries(look ?? {})) {
      if (style?.weight === 600 && LARGE.includes(style.size ?? c.base[part]?.size)) problem(`${label}, ${part}: weight 600 is for a title at size-type-title or under; above it, size leads`);
      if (label.startsWith("state ") || label.includes(" when ")) {
        const base = c.base[part]?.weight;
        if (style?.weight !== undefined && base !== undefined && style.weight !== base) problem(`${label}, ${part}: weight ${style.weight} in a state, ${base} at rest; a state never changes a weight`);
      }
    }
  }
  // STYLES.md, Brand: color-brand marks where the reader is, on the current navigation item, the current tab, a Prompt's mark and the lead
  // panel, and nowhere else.
  if (!BRAND_PLACES.includes(c.name) && JSON.stringify(c).includes("{color-brand}")) problem(`names {color-brand}, which only ${BRAND_PLACES.join(", ")} may: it marks where the reader is`);
  // STYLES.md, Space says what belongs together: a frame's padding is at least the gap inside it.
  for (const [part, style] of Object.entries(c.base)) {
    if (parts[part]?.type !== "box" || typeof style.gap !== "number") continue;
    const framed = (typeof style["border-width"] === "number" && style["border-width"] > 0) || (style.fill && style.fill !== "transparent");
    if (!framed) continue;
    for (const side of ["padding-block", "padding-inline"]) {
      const pad = style[side];
      if (typeof pad === "number" && pad > 0 && pad < style.gap) problem(`${part}: ${side} ${pad} is less than the gap ${style.gap} it holds; a frame's padding is at least the largest gap inside it`);
    }
  }
  // A page layer is the root; an anchored part lies against the part before it, so there must be one.
  for (const p of c.anatomy) {
    const s = c.base[p.part];
    if (s?.position === "page" && p.in) problem(`${p.part} covers the page, which only the root does`);
    if (s?.position === "anchored" && !c.anatomy.slice(0, c.anatomy.indexOf(p)).some((x) => x.in === p.in)) problem(`${p.part} is anchored, and nothing comes before it in ${p.in} to anchor it`);
    if (s?.offset !== undefined && s.position !== "anchored") problem(`${p.part} has an offset, which only an anchored part uses`);
    // A table's columns: a repeated column counts a list's items, and a row of the grid or a part across it needs a
    // grid to hold it; a part across a row of the grid spans the grid's columns.
    for (const t of s?.columns?.tracks ?? []) if (typeof t === "object" && "repeat" in t && inputs[t.repeat]?.type !== "list") problem(`${p.part} repeats a column per item of ${t.repeat}, which is not a list input`);
    const holder = p.in && c.base[p.in];
    if (s?.columns === "parent" && !holder?.columns?.tracks) problem(`${p.part} takes its columns from ${p.in ?? "its holder"}, whose columns are not tracks`);
    if (s?.span !== undefined && !holder?.columns?.tracks && holder?.columns !== "parent") problem(`${p.part} spans the columns of ${p.in ?? "its holder"}, whose columns are neither tracks nor its holder's`);
  }
  // A part cannot take the whole of a row or column it shares: it grows into what the others leave.
  for (const p of c.anatomy) {
    const parent = p.in && c.base[p.in];
    const s = c.base[p.part];
    // In a grid each child has a cell of its own, which fill fills.
    if (!parent || !s || s.position === "overlay" || s.grow || parent.columns !== undefined) continue;
    const along = parent.direction === "row" ? "width" : parent.direction === "column" ? "height" : null;
    const shared = c.anatomy.some((x) => x.in === p.in && x.part !== p.part && c.base[x.part]?.position !== "overlay");
    if (along && s[along] === "fill" && shared) problem(`${p.part} fills the ${parent.direction} of ${p.in}, which it shares; give it grow, so it takes what the others leave`);
  }
  if (current.fails.length > before) continue;

  // Resolve every choice, state and ground (and, on the first ground, every condition), in the order the schema states.
  const unset = new Set();
  const resolveLook = (picks, active, ground, condition = null) => lookOf(c, { picks, states: active, ground, condition, unset });
  // A component with repeated parts has too many axes to cross whole (a table's made over a million combinations). Its
  // first root axis (a table's look) sets most of its vars, so every other axis, root or per part, is crossed with that
  // one axis and varied one at a time: each choice is resolved under every look, and a part's axes, which set no vars
  // and draw only that part, are never crossed with another part's.
  const cross = (axes, from = [{}]) => axes.reduce((acc, ax) => acc.flatMap((pk) => Object.keys(ax.values).map((v) => ({ ...pk, [ax.axis]: v }))), from);
  const defaults = Object.fromEntries(c.axes.map((ax) => [ax.axis, ax.default]));
  const rootSets = cross(c.axes.filter((ax) => !ax.per));
  const perParts = [...new Set(c.axes.filter((ax) => ax.per).map((ax) => ax.per))];
  const pickSets = perParts.length
    ? (() => {
        const [first, ...rest] = c.axes.filter((ax) => !ax.per);
        const looks = cross(first ? [first] : [], [defaults]);
        const alone = (axes) => looks.flatMap((pk) => cross(axes, [pk]).filter((x) => axes.some((ax) => x[ax.axis] !== ax.default)));
        return [...looks, ...rest.flatMap((ax) => alone([ax])), ...perParts.flatMap((per) => alone(c.axes.filter((ax) => ax.per === per)))];
      })()
    : rootSets;
  const cells = [
    ...c.grounds.flatMap((ground) => pickSets.flatMap((picks) => [null, ...stateNames].map((state) => ({ picks, state, ground, condition: null, parts: resolveLook(picks, state ? [state] : [], ground) })))),
    ...conditionNames.flatMap((condition) => pickSets.flatMap((picks) => [null, ...stateNames].map((state) => ({ picks, state, ground: c.grounds[0], condition, parts: resolveLook(picks, state ? [state] : [], c.grounds[0], condition) })))),
  ];
  for (const n of unset) problem(`var:${n} is used, but some choice of axes sets no ${n}`);
  const examples = (c.examples ?? []).map((ex) => {
    const picks = derived({ ...Object.fromEntries(c.axes.map((ax) => [ax.axis, ax.default])), ...(ex.picks ?? {}) }, ex.inputs ?? {});
    return { ...ex, picks, ground: c.grounds[0], parts: resolveLook(picks, ex.state ? [ex.state] : [], c.grounds[0]) };
  });
  const cellName = (cell) => [c.axes.map((ax) => cell.picks[ax.axis]).join(" "), cell.state, cell.condition, cell.ground === c.grounds[0] ? null : `on ${refOf(cell.ground)}`].filter(Boolean).join(", ");

  // Complete: every part has every property its type needs, in every cell.
  const missing = new Set();
  for (const cell of cells) for (const p of c.anatomy) for (const prop of componentSchema.$defs[`${p.type}Style`]?.["x-required-resolved"] ?? []) {
    if (cell.parts[p.part][prop] === undefined && !missing.has(`${p.part}.${prop}`)) {
      missing.add(`${p.part}.${prop}`);
      problem(`${p.part} has no ${prop} in ${cellName(cell)}`);
    }
  }
  // Kept: what an axis keeps is equal across its values, at rest, whatever the other axes are.
  for (const ax of c.axes) {
    for (const [part, props] of Object.entries(ax.keeps ?? {})) {
      const groups = {};
      for (const cell of cells.filter((x) => !x.state && !x.condition)) {
        const others = [...c.axes.filter((o) => o !== ax).map((o) => cell.picks[o.axis]), cell.ground === c.grounds[0] ? "" : `on ${refOf(cell.ground)}`].join(" ").trim();
        (groups[others] ??= []).push(cell);
      }
      for (const [others, group] of Object.entries(groups)) for (const prop of props) {
        const seen = new Set(group.map((cell) => JSON.stringify(cell.parts[part][prop])));
        if (seen.size > 1) problem(`${part} ${prop} differs between its ${ax.axis} values${others ? ` at ${others}` : ""} (${[...seen].join(", ")})`);
      }
    }
  }

  // Contrast: each visible text, icon and line, in its color, on what lies under it: the nearest opaque fill, with any
  // translucent fills above it laid over, or the ground. Each pair of colors is measured once, under the first look
  // that makes it. A side is a token, or one side moved toward another: { mix: [side, side, share] }.
  const parentOf = (part) => parts[part].in;
  const colorSide = (expr) => {
    const ref = refOf(expr);
    if (ref) return ref;
    if (expr && expr.mix) {
      const [x, y] = expr.mix.slice(0, 2).map(colorSide);
      return x && y ? { mix: [x, y, expr.mix[2]] } : null;
    }
    return null;
  };
  const isTranslucent = (expr) => Boolean(expr && expr.alpha);
  const under = (cell, part) => {
    const layers = [];
    for (let box = parentOf(part); box; box = parentOf(box)) {
      const fill = cell.parts[box].fill;
      if (fill === undefined || fill === "transparent") continue;
      if (isTranslucent(fill)) {
        layers.push(fill);
        continue;
      }
      return { base: colorSide(fill), layers, on: "its fill" };
    }
    return { base: refOf(cell.ground), layers, on: refOf(cell.ground) };
  };
  const over = (base, layers) => layers.reduceRight((acc, l) => (acc && colorSide(l.alpha[0]) ? { mix: [acc, colorSide(l.alpha[0]), l.alpha[1]] } : null), base);
  const foreground = (cell, part) => {
    let expr = cell.parts[part][parts[part].type === "line" ? "stroke" : "color"];
    for (let box = parentOf(part); expr === "current" && box; box = parentOf(box)) expr = cell.parts[box].foreground;
    return expr;
  };
  const sideKey = (side) => JSON.stringify(side);
  const measured = new Set();
  const pairs = [];
  for (const cell of cells) {
    if (cell.state && c.states.find((s) => s.state === cell.state).contrast === "exempt") continue;
    for (const p of c.anatomy.filter((x) => ["text", "slot", "icon", "line"].includes(x.type))) {
      if (cell.parts[p.part].visible === false) continue;
      const { base, layers, on } = under(cell, p.part);
      const bg = over(base, layers);
      const fgExpr = foreground(cell, p.part);
      const fg = isTranslucent(fgExpr) ? (bg && colorSide(fgExpr.alpha[0]) ? { mix: [bg, colorSide(fgExpr.alpha[0]), fgExpr.alpha[1]] } : null) : colorSide(fgExpr);
      if (!fg || !bg) {
        problem(`${p.part} in ${cellName(cell)}: its color or what lies under it cannot be measured`);
        continue;
      }
      const k = sideKey([fg, bg, MINIMUM[p.type]]);
      if (measured.has(k)) continue;
      measured.add(k);
      pairs.push({ name: `${c.name} ${[c.axes.map((ax) => cell.picks[ax.axis]).join(" "), cell.state, cell.condition].filter(Boolean).join(", ")}: ${p.part} on ${on}`, fg, bg, min: MINIMUM[p.type] });
      // An underline in its own color is a line: where it is what marks a link, it must be seen.
      const lineExpr = cell.parts[p.part].decoration === "underline" ? cell.parts[p.part]["decoration-color"] : undefined;
      if (lineExpr !== undefined && lineExpr !== "current") {
        const line = isTranslucent(lineExpr) ? (colorSide(lineExpr.alpha[0]) ? { mix: [bg, colorSide(lineExpr.alpha[0]), lineExpr.alpha[1]] } : null) : colorSide(lineExpr);
        const kl = sideKey([line, bg, MINIMUM.line]);
        if (!line) problem(`${p.part}'s underline in ${cellName(cell)}: its color cannot be measured`);
        else if (!measured.has(kl)) {
          measured.add(kl);
          pairs.push({ name: `${c.name} ${[c.axes.map((ax) => cell.picks[ax.axis]).join(" "), cell.state, cell.condition].filter(Boolean).join(", ")}: ${p.part}'s underline on ${on}`, fg: line, bg, min: MINIMUM.line });
        }
      }
    }
  }
  for (const [mode, list] of Object.entries(contrast)) {
    const set = Object.values(resolved).find((r) => (r.combo.mode ?? "default") === mode && Object.entries(defaultContexts).every(([k, v]) => k === "mode" || r.combo[k] === v));
    const hexOfSide = (side) => {
      if (typeof side === "string") return hexOf(set?.tokens[side]);
      if (side && side.mix) {
        const [x, y] = side.mix.slice(0, 2).map(hexOfSide);
        return x && y ? mixHex(x, y, side.mix[2]) : null;
      }
      return null;
    };
    for (const p of pairs) {
      const [fg, bg] = [hexOfSide(p.fg), hexOfSide(p.bg)];
      if (!fg || !bg) {
        fail(`${mode}: ${p.name}: cannot measure a translucent or missing color`);
        continue;
      }
      const r = ratio(fg, bg);
      list.push({ name: p.name, of: { fg: p.fg, bg: p.bg }, fg, bg, r, min: p.min });
      if (r < p.min) fail(`${mode}: ${p.name} is ${r.toFixed(2)}:1, minimum ${p.min}:1`);
    }
  }
  current.ok = (current.ok ?? 0) + cells.length;
  // The report keeps every resolved choice of the root's axes, and each repeated part's choices at rest on the first
  // ground: a table's rows in every state on every ground print a report too large to read back quickly.
  const perAxes = c.axes.filter((ax) => ax.per);
  const reported = cells.filter((cell) => perAxes.every((ax) => cell.picks[ax.axis] === ax.default) || (cell.ground === c.grounds[0] && cell.state === null));
  componentsOut.push({ name: c.name, file: where, description: c.description, data: c, cells: reported, examples });
}

// Every glyph named anywhere is one the icon catalog draws; checked here, after the components, for patterns and
// interfaces too (they are read again in composition).
const catalog = loadCatalog(root);
if (!catalog) fail("icons/catalog.json is missing");
else {
  for (const p of catalogProblems(catalog)) fail(p);
  const glyphsIn = (x, out = []) => {
    if (Array.isArray(x)) x.forEach((v) => glyphsIn(v, out));
    else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) k === "glyph" && typeof v === "string" ? out.push(v) : glyphsIn(v, out);
    return out;
  };
  const named = [
    ...componentDefs.map((d) => d.file),
    ...definitionFiles(root, "patterns").map((d) => d.file),
    ...readdirSync(join(root, "examples")).filter((f) => f.endsWith(".interface.json")).map((f) => `examples/${f}`),
  ];
  for (const file of named) for (const g of glyphsIn(JSON.parse(read(file)))) if (!catalog.glyphs[g]) fail(`${file}: the glyph ${g} is not in icons/catalog.json`);
}

/* ---------------------------------------------------------------- parity */
section("parity");
const spec = read("STYLES.md");
const lineOf = (text) => spec.slice(0, spec.indexOf(text)).split("\n").length;
// Each value STYLES.md states, found by tools/stated-values.mjs, which also writes the tokens' values in their place.
const stated = statements(spec);
if (stated.colorRows < 15) fail(`STYLES.md: found only ${stated.colorRows} rows in the color table`);
{
  const steps = Object.keys(JSON.parse(read("tokens.json"))).filter((n) => n.startsWith("size-type-")).length;
  if (stated.typeSteps !== steps) fail(`STYLES.md: the type table has ${stated.typeSteps} steps, tokens.json has ${steps}`);
}
for (const what of stated.missing) fail(`STYLES.md does not state ${what}`);
const statedSets = contexts(Object.values(resolved));
for (const s of stated.found) {
  const wanted = asStated(statedSets[s.context]?.[s.token], s.kind);
  if (!agrees(s, wanted)) fail(`STYLES.md:${spec.slice(0, s.start).split("\n").length} ${s.token}${s.context === "light" ? "" : ` (${s.context})`} is ${s.stated}, the tokens have ${wanted ?? "nothing"}`);
}
// Each type step's letter spacing is what the tracking rule in tokens.json gives its size (tools/tracking.mjs writes it).
{
  const { rule, steps } = trackingSteps(JSON.parse(read("tokens.json")));
  if (!rule) fail("tokens.json states no tracking rule under $extensions → hazylua.self → tracking");
  else if (![rule.a, rule.b, rule.c].every((n) => typeof n === "number" && Number.isFinite(n))) fail("the tracking rule's a, b and c are numbers");
  else for (const s of steps) if (s.has !== s.wanted) fail(`tracking-type-${s.step} is ${s.has ?? "missing"}, the tracking rule gives ${s.wanted} for ${s.px}px: run node systems/self/tools/tracking.mjs --write`);
}
// The multiples Space and shape states are the space rule's in tokens.json.
{
  const rule = spaceRule(JSON.parse(read("tokens.json")));
  const m = spec.match(/used at multiples ([\d., and]+?)\. Multiples ([\d., and]+?) are allowed only inside a component/);
  const nums = (text) => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!m) fail("STYLES.md, Space and shape, does not state the multiples of size-space (\"used at multiples …. Multiples … are allowed only inside a component\")");
  else if (!rule.problems.length) {
    if (nums(m[1]).join() !== rule.between.join()) fail(`STYLES.md states the multiples ${nums(m[1]).join(", ")}, the space rule in tokens.json lists ${rule.between.join(", ")} between components`);
    if (nums(m[2]).join() !== rule.inside.join()) fail(`STYLES.md states ${nums(m[2]).join(", ")} inside a component, the space rule in tokens.json lists ${rule.inside.join(", ")}`);
  }
}
// Components and Patterns name a type token, never a bare size beside a weight.
const components = spec.search(/^## \d+\. Components$/m);
if (components < 0) fail("STYLES.md has no Components section");
else for (const m of spec.slice(components).matchAll(/\((?:mono, )?(?:12|13|14|16|18)(?:px)?, (?:400|600|muted)|\bmono at (?:12|13|14|16|18)\b/g)) {
  fail(`STYLES.md:${spec.slice(0, components + m.index).split("\n").length} "${m[0]}" is a bare type size: name the type token`);
}

/* ---------------------------------------------------------------- palettes */
// palettes.json is the palette generator's config for this system. This checks its shape and that the token files
// follow it; that the tones hold the colors it generates is checked by the generator, which has the color science.
section("palettes");
if (existsSync(join(root, "palettes.json"))) {
  try {
    const palettesSchema = JSON.parse(read("schemas/palettes.schema.json"));
    const config = JSON.parse(read("palettes.json"));
    const shape = validate(palettesSchema, config, "palettes.json", [], false, palettesSchema);
    for (const e of shape) fail(e);
    if (!shape.length) {
      const files = { base: JSON.parse(read("tokens.json")), light: JSON.parse(read("tokens/light.json")), dark: JSON.parse(read("tokens/dark.json")) };
      for (const [role, spec] of Object.entries(config.roles)) {
        const want = (mode) => `{color-palette-${spec[mode][0]}-${spec[mode][1]}}`;
        if (role in files.light && role in files.dark) {
          for (const mode of ["light", "dark"]) {
            if (files[mode][role].$value !== want(mode)) fail(`palettes.json ${role}: tokens/${mode}.json has ${JSON.stringify(files[mode][role].$value)}, palettes.json says ${want(mode)}`);
          }
        } else if (role in files.base) {
          if (files.base[role].$value !== want("light") || want("light") !== want("dark")) fail(`palettes.json ${role}: tokens.json has ${JSON.stringify(files.base[role].$value)}, palettes.json says ${want("light")} in light and ${want("dark")} in dark`);
        } else fail(`palettes.json ${role}: no such token`);
        for (const mode of ["light", "dark"]) if (!(want(mode).slice(1, -1) in files.base)) fail(`palettes.json ${role}: tokens.json has no ${want(mode).slice(1, -1)}`);
      }
    }
  } catch (e) {
    fail(`palettes.json or palettes.schema.json: ${e.message}`);
  }
}

/* ---------------------------------------------------------------- rules */
// rules.json gives each rule of STYLES.md its level, scope and how it is verified; its words stay in STYLES.md.
section("rules");
let rules = [];
try {
  const rulesSchema = JSON.parse(read("schemas/rules.schema.json"));
  const data = JSON.parse(read("rules.json"));
  const shape = validate(rulesSchema, data, "rules.json", [], false, rulesSchema);
  for (const e of shape) fail(e);
  if (!shape.length) rules = data.rules;
} catch (e) {
  fail(`rules.json or rules.schema.json: ${e.message}`);
}
const ruleIds = new Set();
for (const r of rules) {
  const where = `rules.json ${r.id}`;
  if (ruleIds.has(r.id)) fail(`${where}: two rules share this id`);
  ruleIds.add(r.id);
  for (const id of r.verified.checks ?? []) if (!CHECKS[id]) fail(`${where}: names the check ${id}, which does not exist (${Object.keys(CHECKS).join(", ")})`);
  if (!spec.includes(r.quote)) fail(`${where}: its quote is not in STYLES.md: ${r.quote}`);
  if (r.level !== "must" && !new RegExp(`\\b${r.level.toUpperCase()}\\b`).test(r.quote)) fail(`${where}: a ${r.level.toUpperCase()} rule's quote holds the word ${r.level.toUpperCase()}`);
  if (["axioms", "principles"].includes(r.section) && r.level === "must" && !r.idea) fail(`${where}: an axiom or principle names the idea it serves`);
}
// Every numbered axiom and principle has a rule whose quote is its bold title.
const doctrines = spec.slice(spec.search(/^## 2\. Axioms$/m), spec.search(/^## 4\. /m));
for (const m of doctrines.matchAll(/^\d+\. (\*\*[^*]+\*\*)/gm)) {
  if (!rules.some((r) => r.quote === m[1] && ["axioms", "principles"].includes(r.section))) fail(`STYLES.md:${lineOf(m[1])} ${m[1]} has no rule in rules.json`);
}
// Every SHOULD and MAY after the Levels paragraph lies in the quote of a rule of that level.
const body = spec.search(/^## Summary$/m);
for (const m of spec.matchAll(/\b(SHOULD|MAY)\b/g)) {
  if (m.index < body) continue;
  const covered = rules.some((r) => {
    if (r.level !== m[1].toLowerCase()) return false;
    for (let at = spec.indexOf(r.quote); at >= 0; at = spec.indexOf(r.quote, at + 1)) if (at <= m.index && m.index < at + r.quote.length) return true;
    return false;
  });
  if (!covered) fail(`STYLES.md:${spec.slice(0, m.index).split("\n").length} says ${m[1]}, and no ${m[1]} rule in rules.json quotes it`);
}
current.ok = rules.length;

/* ---------------------------------------------------------------- composition */
// Patterns in patterns/ and interfaces in examples/, against their schemas; and every slot, region and placed item
// across components, patterns and interfaces: what a slot accepts exists, and what is placed in one is accepted there.
section("composition");
const patternDefs = definitionFiles(root, "patterns");
const patternFiles = patternDefs.map((d) => `${d.name}.json`);
const patternFileOf = Object.fromEntries(patternDefs.map((d) => [`${d.name}.json`, d.file]));
const patternSchema = schemas["patterns.schema.json"];
if (patternFiles.length && !patternSchema) fail("schemas/patterns.schema.json is missing");
const patterns = new Map();
for (const name of patternFiles) {
  const where = patternFileOf[name];
  let p;
  try {
    p = JSON.parse(read(where));
  } catch (e) {
    fail(`${where}: not valid JSON (${e.message})`);
    continue;
  }
  if (!patternSchema) continue;
  const shape = validate(patternSchema, p, where, [], true, patternSchema);
  if (shape.length) {
    for (const e of shape) fail(e);
    continue;
  }
  if (p.name !== name.replace(/\.json$/, "")) fail(`${where}: its name is "${p.name}", its file ${name}`);
  patterns.set(p.name, { where, p });
}
const partsOf = (anatomy) => Object.fromEntries((anatomy ?? []).map((x) => [x.part, x]));
// What a slot, region or behavior accepts names only components and patterns that exist.
const acceptsProblems = (accepts, label) => [
  ...(accepts?.components ?? []).filter((n) => !byName.has(n)).map((n) => `${label} accepts "${n}", which is not a component`),
  ...(accepts?.patterns ?? []).filter((n) => !patterns.has(n)).map((n) => `${label} accepts the pattern "${n}", which does not exist`),
];
for (const { where, c } of loaded) for (const x of c.anatomy.filter((x) => x.type === "slot")) for (const e of acceptsProblems({ patterns: x.accepts.patterns }, `slot ${x.part}`)) fail(`${where}: ${e}`);

// One item placed in a slot or region. `complete` asks every slot that is not optional to be filled, as an interface must.
function placedProblems(item, accepts, path, complete) {
  const out = [];
  if (typeof item === "string") {
    if (accepts && !accepts.text) out.push(`${path}: plain text, which this slot does not accept`);
    return out;
  }
  const kind = item.component !== undefined ? "component" : "pattern";
  const name = item[kind];
  if (accepts && !(accepts[`${kind}s`] ?? []).includes(name)) {
    out.push(`${path}: the ${kind} ${name}, which this slot does not accept (it accepts ${[...(accepts.components ?? []), ...(accepts.patterns ?? []).map((n) => `pattern ${n}`), ...(accepts.text ? ["text"] : [])].join(", ")})`);
  }
  const def = kind === "component" ? byName.get(name) : patterns.get(name)?.p;
  if (!def) return out.push(`${path}: ${name} is not a ${kind}`), out;
  const parts = partsOf(def.anatomy);
  if (kind === "component") {
    for (const [axis, v] of Object.entries(item.picks ?? {})) {
      const ax = def.axes.find((x) => x.axis === axis);
      if (!ax?.values[v]) out.push(`${path}: chooses ${axis} ${v}, which ${name} does not have`);
      else if (ax.per) out.push(`${path}: chooses ${axis}, which ${name} takes per ${ax.per} from its data`);
    }
    if (item.state && !def.states.some((s) => s.state === item.state)) out.push(`${path}: is in ${item.state}, which ${name} does not have`);
    for (const k of Object.keys(item.inputs ?? {})) if (!def.inputs?.[k]) out.push(`${path}: gives ${k}, which is not an input of ${name}`);
    for (const k of Object.keys(item.text ?? {})) if (!["text", "component"].includes(parts[k]?.type) && !(parts[k]?.type === "slot" && parts[k].accepts.text)) out.push(`${path}: gives words to ${k}, which ${name} has no text part for`);
  }
  for (const x of item.show ?? []) if (!parts[x]?.optional) out.push(`${path}: shows ${x}, which is not an optional part of ${name}`);
  for (const [slot, items] of Object.entries(item.fill ?? {})) {
    const s = parts[slot];
    if (s?.type !== "slot") {
      out.push(`${path}: fills ${slot}, which is not a slot of ${name}`);
      continue;
    }
    if (s.optional && !(item.show ?? []).includes(slot) && kind === "component") out.push(`${path}: fills ${slot}, an optional slot it does not show`);
    if (s.max !== undefined && items.length > s.max) out.push(`${path}: puts ${items.length} items in ${slot}, which holds at most ${s.max}`);
    items.forEach((x, i) => out.push(...placedProblems(x, s.accepts, `${path} > ${slot}[${i}]`, complete)));
  }
  if (complete) for (const s of Object.values(parts)) if (s.type === "slot" && !s.optional && !(item.fill?.[s.part]?.length || (kind === "component" && item.text?.[s.part]))) out.push(`${path}: leaves ${s.part} of ${name} empty`);
  return out;
}
for (const { where, c } of loaded) for (const ex of c.examples ?? []) for (const [slot, items] of Object.entries(ex.fill ?? {})) {
  const s = c.anatomy.find((x) => x.part === slot);
  if (s?.type !== "slot") fail(`${where}: example "${ex.example}" fills ${slot}, which is not a slot`);
  else items.forEach((x, i) => placedProblems(x, s.accepts, `${where}: example "${ex.example}" > ${slot}[${i}]`, false).forEach(fail));
}

// A pattern's own looks lay out its parts on the surfaces; every other color comes from the components it holds.
const PATTERN_FILLS = new Set(["transparent", "{color-bg}", "{color-room}", "{color-surface}", "{color-surface-2}", "{color-border}", "{color-border-strong}"]);
const PATTERN_INKS = new Set(["current", "{color-text}", "{color-text-muted}", "{color-success}", "{color-warning}", "{color-danger}", "{color-border}", "{color-border-strong}"]);
// STYLES.md, Brand: the one pattern part that may name color-brand, the mark before a Sign in prompt's command.
const BRAND_PATTERN_PARTS = { "sign-in-prompt": ["command-mark"] };
for (const { where, p } of patterns.values()) {
  const problem = (m) => fail(`${where}: ${m}`);
  const parts = {};
  for (const x of p.anatomy ?? []) {
    if (parts[x.part]) problem(`two parts are named ${x.part}`);
    if (x.in && parts[x.in]?.type !== "box") problem(`part ${x.part} is in "${x.in}", which is not an earlier box part`);
    if (x.type === "component") {
      const other = byName.get(x.component);
      if (!other) problem(`part ${x.part} holds "${x.component}", which is not a component`);
      else for (const [axis, v] of Object.entries(x.picks ?? {})) if (!other.axes.find((a) => a.axis === axis)?.values[v]) problem(`part ${x.part} chooses ${axis} ${v}, which ${x.component} does not have`);
    }
    if (x.type === "slot" && !x.accepts) problem(`slot ${x.part} does not say what it accepts`);
    if (x.type === "slot") for (const e of acceptsProblems(x.accepts, `slot ${x.part}`)) problem(e);
    parts[x.part] = x;
  }
  if (p.anatomy?.length && p.anatomy.filter((x) => !x.in).length !== 1) problem(`${p.anatomy.filter((x) => !x.in).length} parts have no "in"; exactly one, the root, has none`);
  if (p.kind !== "behavior" && !p.anatomy?.length) problem(`a ${p.kind} has parts`);
  if (p.kind === "frame" && !Object.values(parts).some((x) => x.type === "slot")) problem("a frame has at least one slot for what it holds");
  for (const e of acceptsProblems(p["applies-to"], "it")) problem(e.replace("it accepts", "it applies to"));
  const stateNames = (p.states ?? []).map((s) => s.state);
  if (new Set(stateNames).size !== stateNames.length) problem("two states share a name");
  const looks = [["base", p.base], ...(p.conditions ?? []).map((x) => [`condition ${x.condition}`, x.look]), ...(p.states ?? []).map((s) => [`state ${s.state}`, s.look])];
  for (const [label, look] of looks) for (const [name, style] of Object.entries(look ?? {})) {
    const x = parts[name];
    if (!x) {
      problem(`${label} styles "${name}", which is not a part`);
      continue;
    }
    for (const e of validate({ $ref: `components.schema.json#/$defs/${x.type}Style` }, style, `${label}, ${name}`)) problem(e);
    for (const prop of SPACE_PROPS) if (typeof style[prop] === "number" && !SPACE.includes(style[prop])) problem(`${label}, ${name}: ${prop} ${style[prop]} is not on the space scale (${SPACE.join(", ")})`);
    // A pattern's gap lies between components, so it is one of the four distances between them, never an inside one.
    if (typeof style.gap === "number" && style.gap !== 0 && !BETWEEN.includes(style.gap)) problem(`${label}, ${name}: gap ${style.gap} lies between components, which sit ${BETWEEN.join(", ")} apart`);
    for (const prop of ["fill"]) if (style[prop] !== undefined && !PATTERN_FILLS.has(style[prop])) problem(`${label}, ${name}: fill ${JSON.stringify(style[prop])} is not a surface; a pattern lays out on surfaces and leaves other colors to its components`);
    for (const prop of ["foreground", "color", "border-color", "border-block-start-color", "border-block-end-color"]) if (style[prop] !== undefined && style[prop] !== "transparent" && !PATTERN_INKS.has(style[prop]) && !(style[prop] === "{color-brand}" && BRAND_PATTERN_PARTS[p.name]?.includes(name))) problem(`${label}, ${name}: ${prop} ${JSON.stringify(style[prop])} is not a text, status or border color`);
    const said = String(style.content ?? "").match(/^message:(.+)$/)?.[1];
    if (said && !(p.messages ?? {})[said]) problem(`${label}, ${name} says message ${said}, which messages does not hold`);
    const held = x.type === "component" ? byName.get(x.component) : null;
    if (held) {
      for (const [axis, v] of Object.entries(style.picks ?? {})) if (!held.axes.find((a) => a.axis === axis)?.values[v]) problem(`${label}, ${name} chooses ${axis} ${v}, which ${x.component} does not have`);
      for (const o of style.show ?? []) if (!held.anatomy.find((a) => a.part === o)?.optional) problem(`${label}, ${name} shows ${o}, which is not an optional part of ${x.component}`);
      if (style.state && !held.states.some((s) => s.state === style.state)) problem(`${label}, ${name} is in ${style.state}, which ${x.component} does not have`);
    }
  }
  for (const s of p.states ?? []) {
    for (const o of s.show ?? []) if (!parts[o]?.optional) problem(`state ${s.state} shows ${o}, which is not an optional part`);
    (s.uses ?? []).forEach((u, i) => placedProblems(u, null, `state ${s.state} uses[${i}]`, false).forEach(problem));
  }
  for (const e of relationProblems(p.relations, parts)) problem(e);
  for (const id of p.rules) if (!ruleIds.has(id)) problem(`applies the rule ${id}, which rules.json does not hold`);

  // On each ground, at rest, in each state and (on the first ground) in each condition: every component it holds lies
  // on a ground it lists, and every text, slot, icon and line meets its minimum on what lies under it, in each mode.
  if (p.anatomy?.length && !p.grounds) problem("has parts, so it lists the grounds it may lie on");
  const clean = !current.fails.some((f) => f.startsWith(`${where}:`));
  const looksOn = clean
    ? [
        ...(p.grounds ?? []).flatMap((ground) => [null, ...stateNames].map((state) => ({ ground, state, condition: null }))),
        ...(p.conditions ?? []).map((x) => ({ ground: p.grounds[0], state: null, condition: x.condition })),
      ]
    : [];
  const measuredPattern = new Set();
  for (const { ground, state, condition } of looksOn) {
    const look = lookOf(p, { states: state ? [state] : [], ground, condition });
    const label = [state, condition, `on ${refOf(ground)}`].filter(Boolean).join(", ");
    const fillUnder = (part) => {
      for (let box = parts[part].in; box; box = parts[box].in) if (look[box]?.fill && look[box].fill !== "transparent") return groundOf(refOf(look[box].fill));
      return refOf(ground);
    };
    const ink = (part) => {
      let expr = look[part][parts[part].type === "line" ? "stroke" : "color"];
      for (let box = parts[part].in; expr === "current" && box; box = parts[box].in) expr = look[box]?.foreground;
      return expr === "current" || expr === undefined ? "color-text" : refOf(expr);
    };
    for (const x of p.anatomy) {
      if (x.type === "component" && byName.get(x.component) && !byName.get(x.component).grounds.includes(`{${fillUnder(x.part)}}`)) problem(`${label}: ${x.part} lies on ${fillUnder(x.part)}, which ${x.component} does not list as a ground`);
      if (!["text", "slot", "icon", "line"].includes(x.type) || look[x.part]?.visible === false) continue;
      for (const { combo, tokens } of Object.values(resolved).filter((r) => Object.entries(defaultContexts).every(([k, v]) => k === "mode" || r.combo[k] === v))) {
        const [fg, bg] = [hexOf(tokens[ink(x.part)]), hexOf(tokens[fillUnder(x.part)])];
        if (!fg || !bg) problem(`${label}: ${x.part}: cannot measure ${ink(x.part)} on ${fillUnder(x.part)}`);
        else if (ratio(fg, bg) < MINIMUM[x.type]) problem(`${combo.mode}, ${label}: ${x.part} is ${ratio(fg, bg).toFixed(2)}:1 on ${fillUnder(x.part)}, minimum ${MINIMUM[x.type]}:1`);
        else if (!measuredPattern.has(`${combo.mode} ${fg} ${bg} ${MINIMUM[x.type]}`) && measuredPattern.add(`${combo.mode} ${fg} ${bg} ${MINIMUM[x.type]}`)) (contrast[combo.mode] ??= []).push({ name: `${p.name} ${label}: ${x.part} on ${fillUnder(x.part)}`, of: { fg: ink(x.part), bg: fillUnder(x.part) }, fg, bg, r: ratio(fg, bg), min: MINIMUM[x.type] });
      }
    }
  }
  for (const ex of p.examples ?? []) {
    if (ex.state && !stateNames.includes(ex.state)) problem(`example "${ex.example}" is in ${ex.state}, which is not a state`);
    placedProblems({ pattern: p.name, show: ex.show, fill: ex.fill }, null, `example "${ex.example}"`, false).forEach(problem);
  }
}
// A pattern may place another, never itself, however far down.
const patternHolds = (p) => [...(p.anatomy ?? []).filter((x) => x.type === "slot").flatMap((x) => x.accepts.patterns ?? [])];
for (const { where, p } of patterns.values()) {
  const seen = [];
  const walk = (n) => {
    if (seen.includes(n)) return n === p.name;
    seen.push(n);
    return patternHolds(patterns.get(n)?.p ?? {}).some(walk);
  };
  if (patternHolds(p).some(walk)) fail(`${where}: can hold itself through its slots`);
}

// Interfaces: one screen each, written against this version, every node placed where it is accepted.
const exampleDir = join(root, "examples");
const interfaceFiles = existsSync(exampleDir) ? readdirSync(exampleDir).filter((f) => f.endsWith(".interface.json")).sort() : [];
const interfaceSchema = schemas["interface.schema.json"];
const interfacesOut = [];
for (const name of interfaceFiles) {
  const where = `examples/${name}`;
  let x;
  try {
    x = JSON.parse(read(where));
  } catch (e) {
    fail(`${where}: not valid JSON (${e.message})`);
    continue;
  }
  if (!interfaceSchema) {
    fail("schemas/interface.schema.json is missing");
    break;
  }
  const shape = validate(interfaceSchema, x, where, [], false, interfaceSchema);
  if (shape.length) {
    for (const e of shape) fail(e);
    continue;
  }
  if (x.name !== name.replace(/\.interface\.json$/, "")) fail(`${where}: its name is "${x.name}", its file ${name}`);
  if (x.system !== basename(root)) fail(`${where}: is written for ${x.system}, not ${basename(root)}`);
  if (x.version !== readFileSync(join(root, "VERSION"), "utf8").trim()) fail(`${where}: is written against ${x.version}; check it against the current version and update it`);
  for (const [k, v] of Object.entries(x.context ?? {})) {
    const m = resolver.modifiers?.[k];
    if (!m) fail(`${where}: context ${k} is not a modifier of the resolver`);
    else if (!(v in (m.contexts ?? {}))) fail(`${where}: context ${k} has no value ${v}`);
  }
  if (!(x.root.pattern && patterns.get(x.root.pattern)?.p.kind === "frame")) warn(`${where}: its root is not a frame pattern`);
  placedProblems(x.root, null, `${where}: root`, true).forEach(fail);
  // The generation contract: a SHOULD may be departed from with a recorded reason, a MUST never, and a requirement the
  // system cannot meet is named with its reason rather than improvised.
  const levels = new Map(rules.map((r) => [r.id, r.level]));
  for (const [i, d] of (x.deviations ?? []).entries()) {
    if (!levels.has(d.rule)) fail(`${where}: deviations[${i}] names ${d.rule}, which is not a rule in rules.json`);
    else if (levels.get(d.rule) !== "should") fail(`${where}: deviations[${i}] departs from ${d.rule}, a ${levels.get(d.rule).toUpperCase()} rule: ${levels.get(d.rule) === "must" ? "a MUST cannot be departed from" : "a MAY needs no record"}`);
    if (!d.reason.trim()) fail(`${where}: deviations[${i}] gives no reason`);
  }
  for (const [i, u] of (x.unsupported ?? []).entries()) if (!u.requirement.trim() || !u.reason.trim()) fail(`${where}: unsupported[${i}] needs both the requirement and the reason`);
  interfacesOut.push({ file: where, data: x });
}
current.ok = patterns.size + interfaceFiles.length;

// Desk and Room: a surface is declared where a region begins, a pattern's box or slot or a floating layer's root (a
// part placed as a layer or a page, or the box it holds directly), and inside it everything takes that surface. A
// Room's opaque baseline is color-room, so its fill is that or transparent over a Room already.
{
  const surfaced = [
    ...loaded.map(({ where, c }) => ({ where, def: c, layered: true })),
    ...[...patterns.values()].map(({ where, p }) => ({ where, def: p, layered: false })),
  ];
  for (const { where, def, layered } of surfaced) {
    const parts = Object.fromEntries((def.anatomy ?? []).map((a) => [a.part, a]));
    const base = def.base ?? {};
    const isLayer = (part) => ["anchored", "page", "overlay"].includes(base[part]?.position);
    for (const a of def.anatomy ?? []) {
      if (!a.surface) continue;
      if (!["box", "slot"].includes(a.type)) fail(`${where}: ${a.part} declares a surface, but only a box or a slot can`);
      if (layered && !(isLayer(a.part) || (a.in && isLayer(a.in)))) fail(`${where}: ${a.part} declares a surface; in a component only a floating layer's root can`);
      const fill = base[a.part]?.fill;
      if (a.surface === "room" && a.type === "box" && fill !== "{color-room}" && fill !== "transparent") fail(`${where}: ${a.part} is a Room, so its fill is {color-room} or transparent, not ${JSON.stringify(fill)}`);
    }
  }
}

// STYLES.md, Radius: rounded frames never nest. In every example, a component placed in a slot whose nearest framed box
// is rounded, with no padding between them on some side, has no rounding of its own when it is framed itself.
{
  const zero = (v) => v === undefined || v === 0 || v === "0";
  const framedLook = (st) => (typeof st?.["border-width"] === "number" && st["border-width"] > 0) || (st?.fill !== undefined && st.fill !== "transparent");
  // A definition's base with each axis's chosen (or default) value laid over it; states and conditions aside.
  const lookAt = (def, picks = {}) => {
    const look = Object.fromEntries(Object.entries(def.base ?? {}).map(([k, v]) => [k, { ...v }]));
    for (const ax of def.axes ?? []) {
      const v = ax.values[picks[ax.axis] ?? ax.default];
      for (const [part, st] of Object.entries(v?.look ?? {})) look[part] = { ...(look[part] ?? {}), ...st };
    }
    return look;
  };
  const defOf = (item) => (item.component !== undefined ? byName.get(item.component) : patterns.get(item.pattern)?.p);
  // The nearest framed box around a slot, and whether every side between them is padded.
  const frameAround = (def, look, slot) => {
    const parts = partsOf(def.anatomy);
    const pad = { "block-start": 0, "block-end": 0, "inline-start": 0, "inline-end": 0 };
    for (let at = parts[slot]?.in; at; at = parts[at]?.in) {
      const st = look[at] ?? {};
      for (const side of Object.keys(pad)) {
        const axis = side.split("-")[0];
        const v = st[`padding-${side}`] ?? st[`padding-${axis}`];
        if (typeof v === "number") pad[side] += v;
      }
      if (parts[at]?.type === "box" && framedLook(st)) return { part: at, rounded: !zero(st.radius), touches: Object.values(pad).some((v) => v === 0) };
    }
    return null;
  };
  const walk = (def, use, where) => {
    const look = lookAt(def, use.picks);
    for (const [slot, items] of Object.entries(use.fill ?? {})) {
      const frame = frameAround(def, look, slot);
      for (const [i, item] of items.entries()) {
        if (typeof item !== "object" || item === null) continue;
        const inner = defOf(item);
        if (!inner) continue;
        const root = (inner.anatomy ?? []).find((a) => !a.in)?.part;
        const st = lookAt(inner, item.picks)[root] ?? {};
        if (frame?.rounded && frame.touches && framedLook(st) && !zero(st.radius))
          fail(`${where} > ${slot}[${i}]: ${item.component ?? item.pattern} is rounded and framed against ${def.name}'s rounded ${frame.part}; rounded frames never nest, so give it a square, flush choice`);
        walk(inner, item, `${where} > ${slot}[${i}]`);
      }
    }
  };
  for (const { where, c } of loaded) for (const ex of c.examples ?? []) walk(c, ex, `${where}: example "${ex.example}"`);
  for (const { where, p } of patterns.values()) for (const ex of p.examples ?? []) walk(p, ex, `${where}: example "${ex.example}"`);
}

// STYLES.md, Space says what belongs together: the line that parts the first item from a frame's head is the same
// hairline that parts its items, never a heavier one. A head is a part named head, header or <something>-head; every
// look that sets the line under it (a choice, a state, a ground, a condition) draws it 1 wide in color-border.
{
  const isHead = (part) => /^(head|header|[a-z]+-head)$/.test(part);
  const lineUnder = (st) => ({
    width: st["border-block-end-width"] ?? st["border-width"],
    color: st["border-block-end-color"] ?? st["border-color"],
  });
  const looksOf = (def) => [
    ["base", def.base],
    ...(def.axes ?? []).flatMap((ax) =>
      Object.entries(ax.values).flatMap(([v, value]) => [
        [`${ax.axis} ${v}`, value.look],
        ...Object.entries(value.states ?? {}).map(([s, look]) => [`${ax.axis} ${v} when ${s}`, look]),
        ...Object.entries(value["on-ground"] ?? {}).flatMap(([g, on]) => [[`${ax.axis} ${v} on ${g}`, on.look], ...Object.entries(on.states ?? {}).map(([s, look]) => [`${ax.axis} ${v} on ${g} when ${s}`, look])]),
      ]),
    ),
    ...(def.conditions ?? []).map((x) => [`condition ${x.condition}`, x.look]),
    ...(def.states ?? []).map((s) => [`state ${s.state}`, s.look]),
  ];
  const defs = [...loaded.map(({ where, c }) => ({ where, def: c })), ...[...patterns.values()].map(({ where, p }) => ({ where, def: p }))];
  for (const { where, def } of defs) {
    const looks = looksOf(def);
    for (const head of (def.anatomy ?? []).map((a) => a.part).filter(isHead)) {
      const lines = looks.filter(([, look]) => look?.[head]).map(([label, look]) => [label, lineUnder(look[head])]);
      if (!lines.some(([, l]) => typeof l.width === "number" && l.width > 0)) continue;
      for (const [label, { width, color }] of lines) {
        if (typeof width === "number" && width > 1) fail(`${where}: ${label} draws the line under ${head} ${width} wide; it is the items' hairline, 1 wide`);
        if (color !== undefined && color !== "transparent" && color !== "{color-border}") fail(`${where}: ${label} draws the line under ${head} in ${color}; it is the items' hairline, in {color-border}, never heavier`);
      }
    }
  }
}

/* ---------------------------------------------------------------- resolution */
// Each interface resolved by tools/resolve.mjs in every mode and density: every item on a ground it lists, every token
// it names resolving, every color it draws meeting its minimum on what lies under it. Its resolved specification in its
// own context is committed beside it, as examples/<name>.resolved.json, and must be what the resolver writes now.
section("resolution");
/** The loaded system, in the form tools/resolve.mjs takes. */
export const system = {
  name: basename(root),
  version: readFileSync(join(root, "VERSION"), "utf8").trim(),
  defaults: defaultContexts,
  sets: Object.values(resolved).map(({ combo, tokens, defs }) => ({ combo, tokens, defs })),
  components: byName,
  patterns,
  // Where each definition's file is, relative to root: an extension's lives under extensions/<name>/.
  files: {
    components: Object.fromEntries(componentDefs.map((d) => [d.name, d.file])),
    patterns: Object.fromEntries(patternDefs.map((d) => [d.name, d.file])),
  },
};
export { root };
const resolvedOut = [];
for (const { file, data } of interfacesOut) {
  const seen = new Set();
  for (const { combo } of system.sets) {
    const label = Object.values(combo).join("+");
    for (const p of resolveInterface(system, data, combo).problems) {
      if (seen.has(p)) continue;
      seen.add(p);
      fail(`${file} in ${label}: ${p}`);
    }
  }
  const { spec } = resolveInterface(system, data);
  if (!schemas["resolved.schema.json"]) fail("schemas/resolved.schema.json is missing");
  else for (const e of validate(schemas["resolved.schema.json"], spec, `${file} resolved`, [], false, schemas["resolved.schema.json"])) fail(e);
  const out = file.replace(/\.interface\.json$/, ".resolved.json");
  const written = format(spec) + "\n";
  if (!existsSync(join(root, out))) fail(`${out} does not exist: run node systems/self/tools/resolve.mjs --write`);
  else if (read(out) !== written) fail(`${out} is not what the resolver writes now: run node systems/self/tools/resolve.mjs --write and review the difference`);
  resolvedOut.push({ file: out, spec });
}
for (const f of existsSync(exampleDir) ? readdirSync(exampleDir).filter((x) => x.endsWith(".resolved.json")) : []) {
  if (!interfaceFiles.includes(f.replace(/\.resolved\.json$/, ".interface.json"))) fail(`examples/${f} has no interface beside it`);
}
current.ok = resolvedOut.length;

/* ---------------------------------------------------------------- manifest */
// The manifest repeats names from every definition, so it is written by tools/manifest.mjs and must be what that writes.
section("manifest");
if (!existsSync(join(root, "manifest.json"))) fail("manifest.json does not exist: run node systems/self/tools/manifest.mjs --write");
else {
  const manifest = JSON.parse(read("manifest.json"));
  if (!schemas["manifest.schema.json"]) fail("schemas/manifest.schema.json is missing");
  else for (const e of validate(schemas["manifest.schema.json"], manifest, "manifest.json", [], false, schemas["manifest.schema.json"])) fail(e);
  if (read("manifest.json") !== manifestText(root)) fail("manifest.json is not what tools/manifest.mjs writes now: run node systems/self/tools/manifest.mjs --write");
  current.ok = 1;
}

/* ---------------------------------------------------------------- implementations */
// An implementation kept in impl/<platform>/ is written from the definition by its tools/generate.mjs, so it must be
// what that writes now: a release that changes a value cannot ship with the old one drawn.
section("implementations");
{
  const implDir = join(root, "impl");
  const kept = existsSync(implDir) ? readdirSync(implDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
  for (const name of kept) {
    const generator = join(implDir, name, "tools", "generate.mjs");
    if (!existsSync(generator)) {
      fail(`impl/${name} has no tools/generate.mjs: every implementation kept here is written from the definition`);
      continue;
    }
    try {
      const { generatedProblems } = await import(pathToFileURL(generator).href);
      for (const p of generatedProblems(root, join(implDir, name))) fail(`impl/${name}: ${p}`);
    } catch (e) {
      fail(`impl/${name}: tools/generate.mjs failed: ${e.message}`);
    }
  }
  current.ok = kept.length;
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
if (!app && isMain) {
  try {
    const tag = `v${version}`;
    const tags = execFileSync("git", ["tag", "--list", tag], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (!tags.split(/\r?\n/).includes(tag)) warn(`git tag ${tag} does not exist yet: the Tag release workflow makes it once the release reaches main`);
  } catch {
    warn("could not list git tags");
  }
}

/* ---------------------------------------------------------------- report */
if (!isMain) {
  // nothing to report
} else if (asJson) {
  // value is resolved; alias names the token it follows, when it follows one; file is where an edit would go.
  const tokensOut = ({ tokens, defs, from }) => Object.fromEntries(Object.entries(tokens).map(([name, value]) => [name, { type: defs[name].$type, description: defs[name].$description, value, alias: isAlias(defs[name].$value) ? aliasName(defs[name].$value) : undefined, file: from[name] }]));
  const out = {
    name: resolver.name,
    description: resolver.description,
    version,
    modifiers: Object.fromEntries(Object.entries(resolver.modifiers ?? {}).map(([name, m]) => [name, { description: m.description, default: m.default, contexts: Object.keys(m.contexts ?? {}) }])),
    combinations: Object.values(resolved).map((r) => ({ combo: r.combo, tokens: tokensOut(r) })),
    contrast,
    components: componentsOut,
    patterns: [...patterns.values()].map(({ where, p }) => ({ file: where, data: p })),
    interfaces: interfacesOut,
    resolved: resolvedOut,
    rules,
    icons: catalog,
    checks: CHECKS,
    room: roomFloor,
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
