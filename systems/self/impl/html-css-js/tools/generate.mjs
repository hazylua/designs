// Writes SELF Web's stylesheets from SELF's definition. Tooling, not part of the definition: plain Node 20 or later, no
// dependencies, so SELF's check can run it.
//
//   node systems/self/impl/html-css-js/tools/generate.mjs           lists every file that differs from what this writes
//   node systems/self/impl/html-css-js/tools/generate.mjs --write   writes them
//
// Every file it names is written from the definition and never by hand: change SELF, then write them again. SELF's
// check fails when one differs from what this writes now, or when a font file fonts.css names is missing.
//
//   tokens.css       every token as a custom property, typed with @property where CSS has a type for it; one scope per
//                    context of each modifier in tokens.resolver.json, as a data attribute (data-mode="dark",
//                    data-density="roomy"), and data-mode="system" following the reader's setting
//   base.css         the page's text, ground and scrollbar, the text and ground set again in each scope that changes the tokens they use
//   components.css   every component, from its file: its parts by data-scope and data-part, its axis values, states,
//                    grounds and conditions, in the order a look resolves in
//   patterns.css     every frame pattern (the workbench frame, sign in), drawn as a component is, then what its looks
//                    cannot say yet (patterns.mjs)
//   utilities.css    spacing and layout classes from the space rule: only the multiples it lists between components
//   fonts.css        @font-face for each family and weight the components use, served from fonts/, font-display optional
//   self-web.css       the layer order and the six files above in it
//   DESIGN_SYSTEM_VERSION  the SELF version these files implement
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { definitionFiles } from "../../../tools/definitions.mjs";
import { spaceRule } from "../../../tools/space.mjs";
import { componentsCss } from "./components.mjs";
import { galleryHtml } from "./gallery.mjs";
import { patternsCss } from "./patterns.mjs";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const systemRoot = resolve(here, "..", "..");

/** The cascade layers, first to last: an app's own styles, outside any layer, come after all of them. */
export const LAYERS = ["self.tokens", "self.base", "self.components", "self.patterns", "self.utilities"];

const GENERIC_FAMILIES = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji"]);
const isAlias = (v) => typeof v === "string" && /^\{[^{}.]+\}$/.test(v);
const aliasName = (v) => v.slice(1, -1);
const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");

/** A token's value as CSS: an alias becomes var() of the token it names, so it follows that token in every scope. */
export function cssValue(type, v) {
  if (isAlias(v)) return `var(--${aliasName(v)})`;
  switch (type) {
    case "color":
      return v.alpha === undefined ? `#${v.components.map(hex2).join("")}` : `rgb(${v.components.map((c) => Math.round(c * 255)).join(" ")} / ${v.alpha})`;
    case "dimension":
    case "duration":
      return `${v.value}${v.unit}`;
    case "cubicBezier":
      return `cubic-bezier(${v.join(", ")})`;
    case "fontFamily":
      return [v].flat().map((f) => (GENERIC_FAMILIES.has(f) ? f : `"${f}"`)).join(", ");
    case "shadow":
      return [v.offsetX, v.offsetY, v.blur, v.spread].map((d) => cssValue("dimension", d)).join(" ") + " " + cssValue("color", v.color);
    default:
      return String(v);
  }
}

/** The tokens a definition points to: its alias, or a shadow's color. */
const refsOf = (def) => [def.$value, def.$value?.color].filter(isAlias).map(aliasName);

/**
 * The CSS type @property gives a token, with an initial value CSS accepts for it, or null where CSS has no type for
 * it (a font list, an easing curve, a shadow). A registered token that ends up with a value of the wrong kind is
 * invalid where it is used, and takes the initial value, instead of drawing something else.
 */
const REGISTERED = {
  color: ["<color>", "transparent"],
  dimension: ["<length>", "0px"],
  duration: ["<time>", "0s"],
  number: ["<number>", "0"],
  fontWeight: ["<number>", "400"],
};

const read = (root, file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const tokensIn = (json) => Object.fromEntries(Object.entries(json).filter(([n]) => !n.startsWith("$")));
const header = (what, version) => `/* SELF ${version}: ${what}\n   Written by tools/generate.mjs from SELF's definition. Do not edit: change the definition and write it again. */\n`;

/**
 * The resolver's sets and modifiers read into tokens: `all` holds every token at the default contexts, and each
 * modifier its contexts and `dependents`, the foundation tokens that follow one of its own and so change with it.
 */
export function resolved(root) {
  const resolver = read(root, "tokens.resolver.json");
  const refs = (sources) => (sources ?? []).map((s) => s.$ref).filter((r) => r && !r.startsWith("#"));
  const foundation = Object.assign({}, ...Object.values(resolver.sets).flatMap((s) => refs(s.sources)).map((f) => tokensIn(read(root, f))));
  const modifiers = Object.entries(resolver.modifiers).map(([name, m]) => ({
    name,
    default: m.default,
    contexts: Object.fromEntries(Object.entries(m.contexts).map(([ctx, sources]) => [ctx, Object.assign({}, ...refs(sources).map((f) => tokensIn(read(root, f))))])),
  }));
  const all = Object.assign({}, foundation, ...modifiers.map((m) => m.contexts[m.default]));

  // A scope that changes a modifier's tokens declares again every foundation token that follows one of them, so a
  // token such as color-room, an alias to color-bg, takes the scope's value and not the one inherited from :root.
  const reaches = (name, targets, seen = new Set()) => {
    if (seen.has(name)) return false;
    seen.add(name);
    return refsOf(all[name] ?? {}).some((r) => targets.has(r) || reaches(r, targets, seen));
  };
  for (const m of modifiers) {
    const own = new Set(Object.keys(m.contexts[m.default]));
    for (const other of modifiers.filter((o) => o !== m))
      for (const name of Object.keys(other.contexts[other.default]))
        if (reaches(name, own)) throw new Error(`${name}, a ${other.name} token, follows a ${m.name} token: a scope for one modifier would leave it stale in the other's`);
    m.dependents = Object.keys(foundation).filter((n) => reaches(n, own));
    m.changes = new Set([...own, ...m.dependents]);
  }
  return { all, modifiers, modeLike: modifiers.find((m) => "light" in m.contexts && "dark" in m.contexts) };
}

/** tokens.css: every token, the default contexts at :root, and one scope per context of each modifier. */
function tokensCss(root, version) {
  const { all, modifiers, modeLike } = resolved(root);
  const decl = (defs, names = Object.keys(defs)) => names.map((n) => `    --${n}: ${cssValue(defs[n].$type, defs[n].$value)};`).join("\n");
  const scheme = (m, ctx) => (["light", "dark"].includes(ctx) && "light" in m.contexts && "dark" in m.contexts ? `    color-scheme: ${ctx};\n` : "");
  const block = (selector, m, ctx) => `  ${selector} {\n${scheme(m, ctx)}${decl(m.contexts[ctx])}\n${decl(all, m.dependents)}\n  }`;
  const rules = [];
  rules.push(`  :root {\n${modeLike ? `    color-scheme: ${modeLike.default};\n` : ""}${decl(all)}\n  }`);
  for (const m of modifiers) for (const ctx of Object.keys(m.contexts)) rules.push(block(`[data-${m.name}="${ctx}"]`, m, ctx));
  if (modeLike) {
    rules.push(block(`[data-${modeLike.name}="system"]`, modeLike, "light"));
    rules.push(`  @media (prefers-color-scheme: dark) {\n${block(`[data-${modeLike.name}="system"]`, modeLike, "dark").replace(/^/gm, "  ")}\n  }`);
  }

  const properties = Object.entries(all)
    .filter(([, def]) => REGISTERED[def.$type])
    .map(([name, def]) => `@property --${name} {\n  syntax: "${REGISTERED[def.$type][0]}";\n  inherits: true;\n  initial-value: ${REGISTERED[def.$type][1]};\n}`);

  const usage = `/* Set a context on any element, and everything inside follows it:\n   ${modifiers.map((m) => `data-${m.name}="${Object.keys(m.contexts).join(`" | "`)}${m === modeLike ? `" | "system` : ""}" (default ${m.default})`).join("\n   ")} */\n`;
  return `${header("its tokens as custom properties", version)}${usage}\n${properties.join("\n")}\n\n@layer self.tokens {\n${rules.join("\n\n")}\n}\n`;
}

/**
 * What a page's text and ground are drawn with, by property, from STYLES: text in color-text on color-bg, in
 * font-sans at the density's base size. Set on body, not :root, so rem keeps the reader's own size.
 */
const BASE = [
  ["background-color", "color-bg"],
  ["color", "color-text"],
  // The ground components lie on (STYLES.md: the page is color-bg): its token's name, which a component's look on a
  // ground is chosen by, and its color, which a mix with the ground reads.
  ["--self-ground", "color-bg", "name"],
  ["--self-ground-fill", "color-bg"],
  ["font-family", "font-sans"],
  ["font-size", "size-type-base"],
  ["line-height", "line-height-type-base"],
];

/**
 * base.css: the page's text and ground. An inherited property is computed where it is set, so text inside a
 * data-mode="dark" region would keep the light text color it inherits from body: every scope that changes a token
 * these use sets the property again. A mode scope also paints its own ground, so its text never sits on the other
 * mode's. In a layer below components and utilities, so anything an app or a component sets wins.
 */
function baseCss(root, version) {
  const { all, modifiers } = resolved(root);
  for (const [, token] of BASE) if (!all[token]) throw new Error(`base.css draws with ${token}, which the definition no longer has`);
  const decls = (list) => list.map(([p, t, how]) => `${p}: ${how === "name" ? t : `var(--${t})`};`).join(" ");
  const lines = [`  body { ${decls(BASE)} }`];
  for (const m of modifiers) {
    const scoped = BASE.filter(([, t]) => m.changes.has(t));
    // The root's font size is what rem is measured from: a size token in rem set there would depend on itself, and
    // every such token would fall back to its initial value. On the root, body sets the size instead.
    const selector = scoped.some(([p]) => p === "font-size") ? `[data-${m.name}]:not(:root)` : `[data-${m.name}]`;
    if (scoped.length) lines.push(`  ${selector} { ${decls(scoped)} }`);
  }
  // STYLES.md, Scrollbar: one scrollbar everywhere, a thin thumb with no track and no arrows, in color-border-strong
  // mixed halfway into the ground it scrolls over. CSS lets a page set only a thin bar's colors, which is the rule's
  // fallback: the hover and drag colors and the exact 4 in 8 need the platform's own drawing. Set on every element,
  // so each mixes with its own ground; touch platforms keep their overlay scrollbars and forced colors the system's.
  for (const token of ["color-border-strong"]) if (!all[token]) throw new Error(`base.css draws the scrollbar with ${token}, which the definition no longer has`);
  lines.push(`  :where(*) { scrollbar-width: thin; scrollbar-color: color-mix(in oklab, var(--color-border-strong) 50%, var(--self-ground-fill, var(--color-bg))) transparent; }`);
  for (const token of ["color-text", "color-text-muted"]) if (!all[token]) throw new Error(`base.css draws native parts with ${token}, which the definition no longer has`);
  return `${header("the page's text and ground, its scrollbar, and the same native parts in every browser", version)}\n@layer self.base {\n${lines.join("\n")}\n${NATIVE.join("\n")}\n}\n`;
}

/**
 * STYLES.md, Platform marks: every browser draws a component the same, so each mark a browser adds on its own is taken
 * off or drawn with SELF's values. Each rule names the browsers it evens out. A selector one browser does not know
 * would drop the whole rule in another, so each browser's pseudo-element or pseudo-class gets a rule of its own.
 */
const NATIVE = [
  // Phones enlarge text they guess is too small after a rotation; SELF's sizes are already set to be read.
  `  :where(html) { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }`,
  // A component's own display would otherwise beat the hidden attribute.
  `  :where([data-scope])[hidden]:not([hidden="until-found"]) { display: none !important; }`,
  `  :where([data-scope]) { -webkit-tap-highlight-color: transparent; }`,
  // Firefox fades placeholders to 54%; color-text-muted already meets contrast at full strength.
  `  :where([data-scope])::placeholder { color: var(--color-text-muted); opacity: 1; }`,
  // Autofill: Chrome and Safari paint a pale blue or yellow fill, Firefox a yellow one and a color filter, each with
  // !important a page cannot beat. An inset shadow covers the fill with the ground the control sits on, and the
  // text keeps SELF's color; the filled value itself is the sign that it was filled in.
  `  :where(input[data-scope], textarea[data-scope], select[data-scope]):autofill { box-shadow: inset 0 0 0 100vmax var(--self-ground-fill, var(--color-bg)); -webkit-text-fill-color: var(--color-text); caret-color: var(--color-text); filter: none; }`,
  `  :where(input[data-scope], textarea[data-scope], select[data-scope]):-webkit-autofill { box-shadow: inset 0 0 0 100vmax var(--self-ground-fill, var(--color-bg)); -webkit-text-fill-color: var(--color-text); caret-color: var(--color-text); transition: background-color 600000s 0s; }`,
  // Number fields: Chrome, Safari and Firefox each draw their own steppers.
  `  :where(input[data-scope])::-webkit-inner-spin-button, :where(input[data-scope])::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }`,
  `  :where(input[type="number"][data-scope]) { -moz-appearance: textfield; }`,
  // Search fields: Chrome and Safari add a clear button and a magnifier inset.
  `  :where(input[data-scope])::-webkit-search-decoration, :where(input[data-scope])::-webkit-search-cancel-button { -webkit-appearance: none; }`,
  // Password and text fields: Edge adds its own reveal and clear buttons beside a component's.
  `  :where(input[data-scope])::-ms-reveal, :where(input[data-scope])::-ms-clear { display: none; }`,
  // Firefox glows a field red once it is invalid and touched; SELF shows invalid through the component's own state.
  `  :where([data-scope]):-moz-ui-invalid { box-shadow: none; }`,
  `  :where([data-scope]):user-invalid { box-shadow: none; outline: none; }`,
  // Firefox draws a dotted inner border inside a focused button, under SELF's focus ring.
  `  :where(button[data-scope])::-moz-focus-inner { border: 0; padding: 0; }`,
  // Disclosure markers: Chrome and Firefox use list-style, Safari a pseudo-element.
  `  :where(summary[data-scope]) { list-style: none; }`,
  `  :where(summary[data-scope])::-webkit-details-marker { display: none; }`,
  // A fieldset's min-content width would let it overflow its column; a textarea resizes only downward on the page.
  `  :where(fieldset[data-scope]) { min-inline-size: 0; }`,
  `  :where(textarea[data-scope]) { resize: vertical; }`,
];

/** utilities.css: spacing on the scale, by multiple, and the few layout classes a screen places things with. */
function utilitiesCss(root, version) {
  const rule = spaceRule(read(root, "tokens.json"));
  if (rule.problems.length) throw new Error(rule.problems.join("; "));
  const tokens = read(root, "tokens.json");
  const steps = [0, ...rule.between];
  const space = (m) => (m === 0 ? "0" : `calc(var(--size-space) * ${m})`);
  const SPACING = [
    ["gap", ["gap"]],
    ["gap-x", ["column-gap"]],
    ["gap-y", ["row-gap"]],
    ["p", ["padding"]],
    ["px", ["padding-inline"]],
    ["py", ["padding-block"]],
    ["ps", ["padding-inline-start"]],
    ["pe", ["padding-inline-end"]],
  ];
  const lines = [];
  for (const [prefix, props] of SPACING) {
    lines.push(`  /* ${props.join(", ")} */`);
    for (const m of steps) lines.push(`  .${prefix}-${m} { ${props.map((p) => `${p}: ${space(m)};`).join(" ")} }`);
  }
  // A named space is a role on the scale: size-space-block between blocks, size-space-section between sections.
  const named = Object.keys(tokens).filter((n) => n.startsWith("size-space-")).map((n) => n.slice("size-space-".length));
  if (named.length) {
    lines.push("  /* gap by role */");
    for (const role of named) lines.push(`  .gap-${role} { gap: var(--size-space-${role}); }`);
  }
  lines.push(
    "  /* layout: a column, a row whose items share a center, wrapping, a grid of equal columns, an item that grows */",
    "  .stack { display: flex; flex-direction: column; }",
    "  .row { display: flex; flex-direction: row; align-items: center; }",
    "  .wrap { flex-wrap: wrap; }",
    "  .grid { display: grid; }",
    ...[1, 2, 3, 4, 5, 6].map((n) => `  .cols-${n} { grid-template-columns: repeat(${n}, minmax(0, 1fr)); }`),
    "  .grow { flex: 1 1 0; min-inline-size: 0; }",
  );
  const note = `/* Spacing comes only in the multiples of size-space the space rule in tokens.json lists between components\n   (${rule.between.join(", ")}): .gap-4 is 4 × size-space. The multiples only a component uses inside itself\n   (${rule.inside.join(", ")}) have no class. Padding and gaps follow the writing direction; there are no margins,\n   because a parent spaces its children. */\n`;
  return `${header("spacing and layout classes", version)}${note}\n@layer self.utilities {\n${lines.join("\n")}\n}\n`;
}

// The Latin subsets, as Fontsource splits them.
const SUBSETS = {
  latin: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD",
  "latin-ext": "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF",
};

/**
 * Each face SELF Web serves: the first family of each font token, at each weight a component or pattern sets it in
 * (400 where it sets none), and at 400 for a font token none of them uses. `file` is under fonts/, named as
 * Fontsource names it, `package` the Fontsource package it comes from.
 */
export function fontFaces(root = systemRoot) {
  const tokens = read(root, "tokens.json");
  const fonts = Object.entries(tokens).filter(([, t]) => t.$type === "fontFamily");
  const used = new Map(fonts.map(([name]) => [name, new Set()]));
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!v || typeof v !== "object") return;
    // A weight that inherits takes one its parent sets, which is counted there.
    if (isAlias(v.font) && used.has(aliasName(v.font)) && v.weight !== "inherit") used.get(aliasName(v.font)).add(v.weight ?? 400);
    Object.values(v).forEach(walk);
  };
  for (const kind of ["components", "patterns"]) for (const d of definitionFiles(root, kind)) walk(read(root, d.file));
  const faces = [];
  for (const [name, t] of fonts) {
    const family = [t.$value].flat()[0];
    const pkg = family.toLowerCase().replace(/\s+/g, "-");
    const weights = used.get(name).size ? [...used.get(name)].sort() : [400];
    for (const weight of weights) for (const subset of Object.keys(SUBSETS)) faces.push({ token: name, family, weight, subset, package: `@fontsource/${pkg}`, file: `${pkg}-${subset}-${weight}-normal.woff2` });
  }
  // One family can lead two tokens; it is served once.
  return faces.filter((f, i) => faces.findIndex((g) => g.file === f.file) === i);
}

/** fonts.css: one @font-face per face, served with the app, never swapped in after first paint (Axiom 1). */
function fontsCss(root, version) {
  const faces = fontFaces(root)
    .map((f) => `@font-face {\n  font-family: "${f.family}";\n  font-style: normal;\n  font-weight: ${f.weight};\n  font-display: optional;\n  src: url("fonts/${f.file}") format("woff2");\n  unicode-range: ${SUBSETS[f.subset]};\n}`)
    .join("\n");
  return `${header("the faces its font tokens name", version)}/* font-display: optional skips a face that is not ready by first paint for that visit, so text is never drawn twice. */\n\n${faces}\n`;
}

/**
 * fonts-preload.html: a <link rel="preload"> per face in the latin subset, for a page's <head>, so a cold visit has
 * every face by first paint and font-display: optional never skips one (STYLES.md, Type: faces SHOULD be preloaded).
 * Its paths are relative to this package's folder, as fonts.css's are; an app that serves the fonts elsewhere rewrites
 * the prefix.
 */
function fontsPreloadHtml(root, version) {
  const links = fontFaces(root)
    .filter((f) => f.subset === "latin")
    .map((f) => `<link rel="preload" href="fonts/${f.file}" as="font" type="font/woff2" crossorigin>`)
    .join("\n");
  return `<!-- SELF ${version}: the faces SELF Web uses, to preload in a page's head. Written by tools/generate.mjs. -->\n${links}\n`;
}

/** components.css: every component the definition has, core first, then each extension. */
function componentsFile(root, version) {
  const defs = definitionFiles(root, "components").map((d) => read(root, d.file));
  return componentsCss(defs, header("its components", version));
}

/** patterns.css: every frame the definition has, core first, then each extension. */
function patternsFile(root, version) {
  const defs = definitionFiles(root, "patterns").map((d) => read(root, d.file));
  return patternsCss(defs, header("its frames", version));
}

/** self-web.css: the one file a page links. */
function selfWebCss(version) {
  return `${header("tokens, fonts, base, components, frames and utilities in their layers", version)}/* Link this file. An app's own styles, outside any layer, come after SELF's. */\n@layer ${LAYERS.join(", ")};\n\n@import url("fonts.css");\n@import url("tokens.css");\n@import url("base.css");\n@import url("components.css");\n@import url("patterns.css");\n@import url("utilities.css");\n`;
}

/** Every file this writes, as { path relative to the package: text }. */
export function generatedFiles(root = systemRoot) {
  const version = readFileSync(join(root, "VERSION"), "utf8").trim();
  return {
    "tokens.css": tokensCss(root, version),
    "base.css": baseCss(root, version),
    "components.css": componentsFile(root, version),
    "patterns.css": patternsFile(root, version),
    "utilities.css": utilitiesCss(root, version),
    "fonts.css": fontsCss(root, version),
    "fonts-preload.html": fontsPreloadHtml(root, version),
    "self-web.css": selfWebCss(version),
    DESIGN_SYSTEM_VERSION: `${version}\n`,
    "examples/components.html": galleryHtml(root, version),
  };
}

/** Each problem with the package at `dir` against the definition at `root`: a file that differs, a font file missing. */
export function generatedProblems(root = systemRoot, dir = here) {
  const out = [];
  for (const [file, text] of Object.entries(generatedFiles(root))) {
    const path = join(dir, file);
    if (!existsSync(path) || readFileSync(path, "utf8") !== text) out.push(`${file} is not what tools/generate.mjs writes now: run node systems/self/impl/html-css-js/tools/generate.mjs --write`);
  }
  for (const f of fontFaces(root)) if (!existsSync(join(dir, "fonts", f.file))) out.push(`fonts/${f.file} is missing: run pnpm fonts in systems/self/impl/html-css-js`);
  const version = readFileSync(join(root, "VERSION"), "utf8").trim();
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  if (pkg.version !== version) out.push(`package.json says ${pkg.version}, SELF is ${version}: its version is the SELF version it implements`);
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const files = generatedFiles();
  if (process.argv.includes("--write")) {
    for (const [file, text] of Object.entries(files)) writeFileSync(join(here, file), text);
    console.log(`wrote ${Object.keys(files).join(", ")}`);
  } else {
    const problems = generatedProblems();
    for (const p of problems) console.log(p);
    process.exitCode = problems.length ? 1 : 0;
  }
}
