import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { definitionFiles } from "../../systems/self/tools/definitions.mjs";
import { spaceRule } from "../../systems/self/tools/space.mjs";
import { loadWordmark } from "../../systems/self/tools/wordmark.mjs";
import { catalogue, cellsOf, layered } from "../../systems/self/impl/html-css-js/tools/gallery.mjs";
import { cssValue, fontFaces, LAYERS, resolved } from "../../systems/self/impl/html-css-js/tools/generate.mjs";
import { iconSvg, markup, wordmarkMarkup } from "../../systems/self/impl/html-css-js/tools/markup.mjs";
import { patternAsDef } from "../../systems/self/impl/html-css-js/tools/components.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const system = join(repo, "systems", "self");
const impl = join(system, "impl", "html-css-js");

const LOCALE = "en";
const MESSAGES = {
  "site.address": "://self-web",
  "site.title": "SELF Web {version}",
  "site.source": "Source",
  "mode.label": "Mode",
  "mode.light": "Light",
  "mode.dark": "Dark",
  "mode.system": "System",
  "density.label": "Density",
  "density.compact": "Compact",
  "density.roomy": "Roomy",
  "views.label": "Views",
  "view.overview": "Overview",
  "view.tokens": "Tokens",
  "view.palettes": "Palettes",
  "view.type": "Type",
  "view.layout": "Space and layout",
  "view.components": "Components",
  "view.icons": "Icons",
  "view.patterns": "Patterns",
  "patterns.eyebrow": "components.css",
  "patterns.title": "Patterns",
  "patterns.list": "All patterns",
  "patterns.kind.frame": "Frames",
  "patterns.kind.composition": "Compositions",
  "patterns.kind.behavior": "Behaviors",
  "window.title": "Transactions",
  "overview.eyebrow": "SELF {version} · @hazylua/self-web",
  "overview.title": "SELF Web",
  "overview.components": "Components",
  "overview.tokens": "Tokens",
  "overview.themes": "Palettes",
  "overview.icons": "Icons",
  "overview.use": "Add to a page",
  "overview.scopes": "Palette, mode and density",
  "overview.scopesWords": "Attributes for any element",
  "overview.files": "Files",
  "overview.layers": "Cascade layers, first to last",
  "overview.notYet": "Not included",
  "overview.notYetWords": "Scripts for menus, popovers, dialogs, drawers, tabs and sliders",
  "files.self-web.css": "Imports of the next five files",
  "files.tokens.css": "Custom properties",
  "files.fonts.css": "@font-face rules",
  "files.base.css": "Page text and background",
  "files.components.css": "Components and extensions",
  "files.utilities.css": "Spacing and layout classes",
  "files.self-web.min.css": "All of the above in one file",
  "files.themes.css": "The other palettes, linked on its own",
  "files.drawings.css": "An Index sidebar's drawings, linked on its own",
  "scope.theme": "one of the palettes, beside data-mode; needs themes.css",
  "scope.mode": "light (default), dark or system",
  "scope.density": "compact (default) for tools, roomy for conversation",
  "tokens.eyebrow": "tokens.css",
  "tokens.title": "Tokens",
  "tokens.name": "Token",
  "tokens.value": "Value",
  "tokens.group.color": "Color",
  "tokens.group.font": "Font families",
  "tokens.group.type": "Type steps",
  "tokens.group.space": "Space",
  "tokens.group.radius": "Radius",
  "tokens.group.size": "Sizes",
  "tokens.group.motion": "Motion",
  "tokens.group.effect": "Opacity and shadow",
  "tokens.alias": "→ {name}",
  "tokens.count": "{count} tokens",
  "palettes.eyebrow": "palettes.json · color-palette-<role>-<mode>",
  "palettes.title": "Palettes",
  "palettes.tone": "{palette} {tone}",
  "palettes.choose": "Draw this site in",
  "palettes.current": "Palette: {name}",
  "palettes.label": "Palette",
  "type.eyebrow": "font-* · size-type-* · line-height-type-* · tracking-type-*",
  "type.title": "Type",
  "type.families": "Families",
  "type.steps": "Steps",
  "type.sample": "Quiet surfaces, compact and exact",
  "type.pangram": "The five boxing wizards jump quickly. 0123456789",
  "type.step": "{size} · line height {leading} · tracking {tracking}",
  "layout.eyebrow": "utilities.css",
  "layout.title": "Space and layout",
  "layout.scale": "The space scale",
  "layout.inside": "Inside a component only: {values}",
  "layout.classes": "Classes",
  "layout.demos": "Layout",
  "layout.stack": "stack gap-2",
  "layout.row": "row gap-2",
  "layout.grid": "grid cols-3 gap-2",
  "layout.grow": "row gap-2, the middle item grow",
  "layout.multiple": "{n} × size-space",
  "components.eyebrow": "components.css",
  "components.title": "Components",
  "components.extension": "Extension: {name}",
  "components.other": "Components",
  "components.examples": "Examples",
  "components.axes": "Axes",
  "components.states": "States",
  "components.anatomy": "Anatomy",
  "components.markup": "Markup of the first example",
  "components.axis": "data-{axis}",
  "components.default": "(default)",
  "components.state": "data-{state}",
  "components.part": "{type}",
  "components.partIn": "{type} in {parent}",
  "components.repeats": ", one per {input}",
  "components.optional": ", optional",
  "components.list": "All components",
  "icons.eyebrow": "icons/catalog.json",
  "icons.title": "Icons",
  "icons.lead": "{count} glyphs from {source} {version}",
};
const text = (id, values = {}) => {
  if (MESSAGES[id] === undefined) throw new Error(`no message ${id}`);
  return MESSAGES[id].replace(/\{([a-zA-Z]+)\}/g, (_, k) => values[k]);
};
const formatCount = new Intl.NumberFormat(LOCALE);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const words = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const titleOf = (name) => name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, " ");
const read = (file) => JSON.parse(readFileSync(join(system, file), "utf8"));

// ---- SELF's definition and SELF Web's own pieces --------------------------------------------------------------------

const version = readFileSync(join(system, "VERSION"), "utf8").trim();
const componentFiles = definitionFiles(system, "components");
const defs = new Map(componentFiles.map((d) => [d.name, read(d.file)]));
// Each pattern with parts, drawn as SELF Web draws it: as a component of its own scope.
const patternFiles = definitionFiles(system, "patterns").filter((d) => read(d.file).anatomy);
const patterns = new Map(patternFiles.map((d) => [d.name, read(d.file)]));
for (const [n, p] of patterns) defs.set(n, patternAsDef(p));
const icons = read("icons/catalog.json");
const drawing = loadWordmark(system);
const env = { defs, icons, wordmark: drawing };
const tokens = resolved(system);
const palettes = read("palettes.json");
const space = spaceRule(read("tokens.json"));

/** The specification's component groups, then each extension's, as [{ title, names }]. */
const groups = (() => {
  const out = catalogue(readFileSync(join(system, "STYLES.md"), "utf8"))
    .map((g) => ({ title: g.title, names: g.names.filter((n) => defs.has(n)) }))
    .filter((g) => g.names.length);
  const named = new Set(out.flatMap((g) => g.names));
  for (const f of componentFiles) {
    if (named.has(f.name)) continue;
    const title = f.extension ? text("components.extension", { name: f.extension }) : text("components.other");
    if (out.at(-1)?.title !== title) out.push({ title, names: [] });
    out.at(-1).names.push(f.name);
  }
  return out;
})();
const groupOf = new Map(groups.flatMap((g) => g.names.map((n) => [n, g.title])));

// ---- SELF components, in SELF Web's markup --------------------------------------------------------------------------
// The site writes the few it lays itself out with by hand, as the README's Markup section says an app does.

const part = (scope, name, extra = "") => `data-scope="${scope}" data-part="${name}"${extra}`;

/** A Panel: a titled region, its content in the body. */
const panel = (title, content, { id, flush = false } = {}) =>
  `<section ${part("panel", "container")}${flush ? ' data-body="flush"' : ""} role="region"${id ? ` id="${id}"` : ""} aria-label="${esc(title)}">
  <div ${part("panel", "head")}><div ${part("panel", "heading")}><h2 ${part("panel", "title")}>${esc(title)}</h2></div></div>
  <div ${part("panel", "body")}><div ${part("panel", "content")}>${content}</div></div>
</section>`;

/** A Description list: labels and their values. */
const descriptionList = (rows) =>
  `<div ${part("description-list", "container")} role="list">${rows
    .map(([label, value]) => `<div ${part("description-list", "row")} role="listitem"><div ${part("description-list", "term")}><span ${part("description-list", "label")}>${label}</span></div><span ${part("description-list", "value")}>${value}</span></div>`)
    .join("")}</div>`;

/** A Stat: one figure under its label. */
const stat = (label, value) =>
  `<div ${part("stat", "container")} role="group"><span ${part("stat", "label")}>${esc(label)}</span><div ${part("stat", "row")}><span ${part("stat", "value")} dir="ltr">${esc(value)}</span></div></div>`;

/** An Output: text to take away, selected whole. */
const output = (s) => `<div ${part("output", "container")} role="region" tabindex="0"><span ${part("output", "text")} dir="ltr">${esc(s)}</span></div>`;

/** A Chip. */
const chip = (label, { technical = false, tone } = {}) =>
  `<span ${part("chip", "container")}${technical ? ' data-content="technical"' : ""}${tone ? ` data-tone="${tone}"` : ""}><span ${part("chip", "label")}${technical ? ' dir="ltr"' : ""}>${esc(label)}</span></span>`;

/** A Work grid of tiles: `fit` fills the row with tiles at least 192 wide, otherwise `columns` columns. */
// In a Panel a work grid is square and borderless (frame in-panel): rounded frames never nest.
const workGrid = (tiles, { columns, fill, inPanel } = {}) =>
  `<div ${part("work-grid", "container")}${inPanel ? ' data-frame="in-panel"' : ""}${columns ? ` style="--columns: ${columns}"` : ' data-flow="fit"'} role="group"><div ${part("work-grid", "tiles")}>${tiles
    .map((t) => `<div ${part("work-grid-tile", "container")}${fill ? ` data-fill="${fill}"` : ""} role="group"><div ${part("work-grid-tile", "content")}>${t}</div></div>`)
    .join("")}</div></div>`;

/**
 * A Table: a name column, then value columns, each value with optional swatches drawn before it. The table's columns
 * are counted from its head (--columns-count), so every row's cells line up under it.
 */
const table = ({ caption, head, rows }) => {
  const [nameHead, ...valueHeads] = head;
  // Every row lays its cells in the grid's columns, the lead and end columns included, so they are drawn empty.
  const lead = (p) => `<div ${part("table", p)}><div ${part("table", `${p}-mark`)}></div></div>`;
  const cell = (c) => `<div ${part("table", "cell")} data-align="end" role="cell"${c.title ? ` title="${esc(c.title)}"` : ""}><div ${part("table", "cell-value")} class="row gap-2">${c.swatch ?? ""}<span dir="ltr">${esc(c.text)}</span></div></div>`;
  return `<div ${part("table", "container")} data-frame="in-panel" role="table" style="--columns-count: ${valueHeads.length}"><div ${part("table", "caption")}><span ${part("table", "caption-text")}>${esc(caption)}</span></div>
<div ${part("table", "grid")}><div ${part("table", "head")} role="row">${lead("head-lead")}<div ${part("table", "head-name")} role="columnheader"><div ${part("table", "head-name-label")}><span ${part("table", "head-name-text")}>${esc(nameHead)}</span></div></div>${valueHeads
    .map((h) => `<div ${part("table", "head-cell")} data-column-align="end" role="columnheader"><div ${part("table", "head-label")}><span ${part("table", "head-text")}>${esc(h)}</span></div></div>`)
    .join("")}<div ${part("table", "head-end")}></div></div>
${rows
  .map((r) => `<div ${part("table", "row")} role="row">${lead("lead")}<div ${part("table", "name")} role="rowheader"${r.title ? ` title="${esc(r.title)}"` : ""}><div ${part("table", "name-stack")}><span ${part("table", "name-text")} dir="ltr">${esc(r.name)}</span></div></div>${r.cells.map(cell).join("")}${lead("end")}</div>`)
  .join("\n")}
</div></div>`;
};

// ---- The frame: SELF's workbench frame -----------------------------------------------------------------------------

const VIEWS = [
  { id: "overview", path: "index.html" },
  { id: "tokens", path: "tokens.html" },
  { id: "palettes", path: "palettes.html" },
  { id: "type", path: "type.html" },
  { id: "layout", path: "layout.html" },
  { id: "components", path: "components/index.html" },
  { id: "patterns", path: "patterns/index.html" },
  { id: "icons", path: "icons.html" },
];

/** A Segmented control of choices; site.js moves the chosen one and sets the scope it names. */
const segmented = (name, values, chosen) =>
  `<div ${part("segmented", "container")} role="radiogroup" aria-label="${esc(text(`${name}.label`))}" data-preference="${name}">${values
    .map((v) => `<button ${part("segmented", "option")} type="button" role="radio" value="${v}" data-chosen="${v === chosen ? "yes" : "no"}" aria-checked="${v === chosen}"><span ${part("segmented", "option-text")}>${esc(text(`${name}.${v}`))}</span></button>`)
    .join("")}</div>`;

/** The sidebar of the component pages: a Nav item per component, under its group. */
const componentNav = (current, prefix) =>
  `<nav class="stack gap-4" aria-label="${esc(text("components.list"))}">${groups
    .map(
      (g) => `<div class="stack gap-2"><p class="eyebrow px-2">${esc(g.title)}</p><ul class="stack" role="list">${g.names
        .map((n) => `<li>${navItem(`${prefix}components/${n}.html`, titleOf(n), n === current)}</li>`)
        .join("")}</ul></div>`,
    )
    .join("")}</nav>`;

/** A Nav item: one place in the sidebar, current when it is this page. */
function navItem(href, name, current) {
  return `<a ${part("nav-item", "container")} href="${href}"${current ? ' aria-current="page"' : ""}><span ${part("nav-item", "lead")}><span ${part("nav-item", "name")}>${esc(name)}</span></span></a>`;
}

/** One page of the site, at `path` under the site's root. */
function page({ path, view, title, eyebrow, lead, content, sidebar }) {
  const prefix = "../".repeat(path.split("/").length - 1);
  const views = `<nav class="stack gap-2" aria-label="${esc(text("views.label"))}"><ul class="stack" role="list">${VIEWS.map(
    (v) => `<li>${navItem(`${prefix}${v.path}`, text(`view.${v.id}`), v.id === view)}</li>`,
  ).join("")}</ul></nav>`;
  return `<!doctype html>
<!-- SELF ${version}: the SELF Web preview. Written by tools/self-web-preview/build.mjs from SELF's definition. -->
<html lang="${LOCALE}" dir="ltr" data-mode="system" data-density="compact">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(text("site.title", { version }))}</title>
<link rel="icon" type="image/svg+xml" href="${prefix}icon.svg">
<script>
  // The reader's mode and density, set before the first paint so nothing changes after it.
  for (const name of ["theme", "mode", "density"]) { const v = localStorage.getItem("self-web-preview." + name); if (v) document.documentElement.setAttribute("data-" + name, v); }
</script>
${fontPreloads(prefix)}
<link rel="stylesheet" href="${prefix}self-web/self-web.min.css"><link rel="stylesheet" href="${prefix}self-web/themes.min.css"><link rel="stylesheet" href="${prefix}self-web/drawings.min.css">
<link rel="stylesheet" href="${prefix}site.css">
</head>
<body>
<div class="frame">
<aside class="frame-sidebar">
<div class="frame-side-scroll">
  <div class="frame-side-top">
    <div class="frame-side-head row gap-2 px-2">
      <a ${part("wordmark", "container")} href="${prefix}index.html">${wordmarkMarkup(text("site.address"), drawing)}</a>
      ${chip(version, { technical: true })}
      <div ${part("sidebar", "divider")} aria-hidden="true"></div>
    </div>
    ${views}
${sidebar ? `    ${sidebar}\n` : ""}  </div>
  <div class="frame-side-foot stack gap-2">
    ${segmented("mode", ["light", "dark", "system"], "system")}
    ${segmented("density", ["compact", "roomy"], "compact")}
    <p class="frame-status"><a href="https://github.com/hazylua/designs/tree/main/systems/self/impl/html-css-js">${esc(text("site.source"))}</a></p>
  </div>
</div>
<div ${part("sidebar", "shadow")} aria-hidden="true"></div>
<div ${part("sidebar", "edge")} aria-hidden="true"></div>
</aside>
<main class="frame-main stack gap-6">
  <header class="stack gap-2">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h1 class="page-title">${esc(title)}</h1>
${lead ? `    <p class="lead">${words(lead)}</p>\n` : ""}  </header>
${content}
</main>
</div>
<script src="${prefix}site.js"></script>
</body>
</html>
`;
}

// ---- Pages ---------------------------------------------------------------------------------------------------------

const tokenNames = Object.keys(tokens.all);
const hostedAt = `https://hazylua.dev/designs/systems/self/impl/html-css-js/${version}/self-web.min.css`;

function overview() {
  const stats = [
    [text("overview.components"), componentFiles.length],
    [text("overview.tokens"), tokenNames.length],
    [text("overview.themes"), Object.keys(palettes.themes).length],
    [text("overview.icons"), Object.keys(icons.glyphs).length],
  ];
  const files = ["self-web.css", "tokens.css", "fonts.css", "base.css", "components.css", "utilities.css", "self-web.min.css", "themes.css", "drawings.css"];
  const content = [
    `<div class="grid cols-4 gap-4 stats">${stats.map(([l, v]) => stat(l, formatCount.format(v))).join("")}</div>`,
    panel(
      text("overview.use"),
      `<div class="stack gap-4">${output(`<link rel="stylesheet" href="${hostedAt}">`)}${output(`<html lang="en" data-mode="system" data-density="compact">`)}</div>`,
    ),
    `<div class="grid cols-2 gap-6 halves">${panel(
      text("overview.scopes"),
      `<div class="stack gap-4"><p class="words">${esc(text("overview.scopesWords"))}</p>${descriptionList(tokens.modifiers.map((m) => [`<code>data-${m.name}</code>`, esc(text(`scope.${m.name}`))]))}</div>`,
    )}${panel(text("overview.layers"), `<div class="stack gap-2">${LAYERS.map((l) => chip(l, { technical: true })).join("")}</div>`)}</div>`,
    panel(text("overview.files"), descriptionList(files.map((f) => [`<code>${f}</code>`, esc(text(`files.${f}`))]))),
    panel(text("overview.notYet"), `<p class="words">${esc(text("overview.notYetWords"))}</p>`),
  ].join("\n");
  return page({ path: "index.html", view: "overview", title: text("overview.title"), eyebrow: text("overview.eyebrow", { version }), content });
}

/** A token's value as the site shows it: an alias names its token; a size in rem also says its pixels. */
function shown(def) {
  const css = cssValue(def.$type, def.$value);
  const alias = css.match(/^var\(--(.+)\)$/);
  if (alias) return text("tokens.alias", { name: alias[1] });
  if (def.$type === "color" && def.$value.hex && def.$value.alpha === undefined) return def.$value.hex;
  if (def.$type === "dimension" && def.$value.unit === "rem") return `${css} (${def.$value.value * 16}px)`;
  if (def.$type === "fontFamily") return [def.$value].flat()[0];
  return css;
}

function tokensPage() {
  const ORDER = ["color", "font", "type", "space", "radius", "size", "motion", "effect"];
  const kindOf = (n) =>
    n.startsWith("color-") ? "color"
    : n.startsWith("font-") ? "font"
    : /^(size-type|line-height|tracking)-/.test(n) ? "type"
    : n.startsWith("size-space") ? "space"
    : n.startsWith("size-radius") ? "radius"
    : n.startsWith("size-") ? "size"
    : /^(duration|ease)-/.test(n) ? "motion"
    : "effect";
  const modeLike = tokens.modifiers.find((m) => "light" in m.contexts && "dark" in m.contexts);
  const contextsOf = (n) => tokens.modifiers.find((m) => n in m.contexts[m.default]);
  const swatch = (n, scope) => `<span class="swatch" data-${scope.name}="${scope.ctx}" style="background: var(--${n})" aria-hidden="true"></span>`;
  const byKind = new Map(ORDER.map((k) => [k, []]));
  for (const n of tokenNames) if (!n.startsWith("color-palette-")) byKind.get(kindOf(n)).push(n);
  const sections = [];
  for (const [kind, names] of byKind) {
    if (!names.length) continue;
    // Within a group, tokens that change with a modifier get a column per context; the rest, one value.
    const sets = new Map();
    for (const n of names) {
      const m = contextsOf(n);
      const key = m?.name ?? "";
      if (!sets.has(key)) sets.set(key, { m, names: [] });
      sets.get(key).names.push(n);
    }
    const tables = [...sets.values()].map(({ m, names }) => {
      const contexts = m ? Object.keys(m.contexts) : [null];
      const head = [text("tokens.name"), ...contexts.map((c) => (c ? text(`${m.name}.${c}`) : text("tokens.value")))];
      const rows = names.map((n) => ({
        name: `--${n}`,
        title: tokens.all[n].$description,
        cells: contexts.map((c) => {
          const def = c ? m.contexts[c][n] : tokens.all[n];
          const isColor = def.$type === "color";
          return { text: shown(def), swatch: isColor ? swatch(n, c ? { name: m.name, ctx: c } : { name: modeLike.name, ctx: modeLike.default }) : undefined };
        }),
      }));
      return table({ caption: text("tokens.count", { count: formatCount.format(names.length) }), head, rows });
    });
    sections.push(panel(text(`tokens.group.${kind}`), `<div class="stack gap-4">${tables.join("")}</div>`, { id: kind }));
  }
  return page({ path: "tokens.html", view: "tokens", title: text("tokens.title"), eyebrow: text("tokens.eyebrow"), content: sections.join("\n") });
}

const swatch = (held, size, theme) =>
  `<span ${part("palette-swatch", "container")}${theme ? ` data-theme="${theme}"` : ""} data-size="${size}"${held ? ` data-held="${held}"` : ""} aria-hidden="true">${["ink", "wall", "spark"].map((bar) => `<span ${part("palette-swatch", bar)}></span>`).join("")}</span>`;

function palettePicker() {
  const themes = Object.entries(palettes.themes);
  const options = themes
    .map(([id, theme], i) => `<button ${part("palette-picker", "option")} type="button" role="radio" value="${id}" data-chosen="${i ? "no" : "yes"}" aria-checked="${!i}"><span ${part("palette-picker", "option-swatch")}>${swatch("", "sm", id)}</span><span ${part("palette-picker", "option-name")}>${esc(theme.name)}</span></button>`)
    .join("");
  return `<div ${part("palette-picker", "container")} data-open="no" data-current-name="${esc(text("palettes.current", { name: "{name}" }))}">
<button ${part("palette-picker", "button")} type="button" aria-expanded="false" aria-controls="palette-options" aria-label="${esc(text("palettes.current", { name: themes[0][1].name }))}">${swatch("palette-picker.current", "md")}${iconSvg(icons, "chevron-down", { "data-scope": "palette-picker", "data-part": "glyph" })}</button>
<div ${part("palette-picker", "options")} id="palette-options" role="radiogroup" aria-label="${esc(text("palettes.label"))}" data-preference="theme" hidden>${options}</div>
</div>`;
}

function palettesPage() {
  const themes = Object.entries(palettes.themes);
  const roles = Object.keys(themes[0][1].roles);
  const modes = ["light", "dark"];
  const tile = (theme, role, mode) => {
    const [palette, tone] = theme.roles[role][mode];
    return `<li class="tone row gap-2"><span class="swatch" style="background: var(--${role})" aria-hidden="true"></span><span class="tone-name" dir="ltr">${esc(role)}</span><span class="tone-from" dir="ltr">${esc(text("palettes.tone", { palette, tone }))}</span></li>`;
  };
  const sections = themes.map(([id, theme]) =>
    panel(
      theme.name,
      `<div class="stack gap-4"><code dir="ltr">data-theme="${id}"</code><div class="grid cols-2 gap-4 halves">${modes
        .map((mode) => `<div class="theme-mode stack gap-2" data-theme="${id}" data-mode="${mode}"><p>${esc(text(`mode.${mode}`))}</p><ul class="tones" role="list">${roles.map((role) => tile(theme, role, mode)).join("")}</ul></div>`)
        .join("")}</div></div>`,
      { id },
    ),
  );
  return page({ path: "palettes.html", view: "palettes", title: text("palettes.title"), eyebrow: text("palettes.eyebrow"), content: [`<div class="stack gap-2"><p class="eyebrow">${esc(text("palettes.choose"))}</p>${palettePicker()}</div>`, ...sections].join("\n") });
}

function typePage() {
  const faces = fontFaces(system);
  const families = tokenNames
    .filter((n) => n.startsWith("font-"))
    .map((n) => {
      const family = [tokens.all[n].$value].flat()[0];
      const weights = [...new Set(faces.filter((f) => f.token === n || f.family === family).map((f) => f.weight))].join(", ");
      return `<div class="stack gap-2">${chip(`--${n}`, { technical: true })}<p class="family" style="font-family: var(--${n})">${esc(text("type.pangram"))}</p><p class="words" dir="ltr">${esc(family)} · ${esc(weights)}</p></div>`;
    });
  const steps = tokenNames
    .filter((n) => n.startsWith("size-type-") && n !== "size-type-base")
    .map((n) => n.slice("size-type-".length))
    .map((s) => {
      const size = shown(tokens.all[`size-type-${s}`]);
      const leading = tokens.all[`line-height-type-${s}`]?.$value;
      const tracking = tokens.all[`tracking-type-${s}`]?.$value;
      const style = `font-size: var(--size-type-${s}); line-height: var(--line-height-type-${s}); letter-spacing: calc(var(--tracking-type-${s}) * 1em)`;
      return `<div class="stack gap-2">${chip(s, { technical: true })}<p class="step" style="${style}">${esc(text("type.sample"))}</p><p class="words" dir="ltr">${esc(text("type.step", { size, leading, tracking }))}</p></div>`;
    });
  const content = [
    panel(text("type.families"), `<div class="stack gap-6">${families.join("")}</div>`),
    panel(text("type.steps"), `<div class="stack gap-6">${steps.join("")}</div>`),
  ].join("\n");
  return page({ path: "type.html", view: "type", title: text("type.title"), eyebrow: text("type.eyebrow"), content });
}

function layoutPage() {
  if (space.problems.length) throw new Error(space.problems.join("; "));
  const scale = [0, ...space.between].map(
    (m) => `<div class="row gap-4"><span class="scale-label" dir="ltr">${m}</span><span class="scale-track"><span class="scale-bar" style="inline-size: calc(var(--size-space) * ${m})"></span></span><span class="words" dir="ltr">${esc(text("layout.multiple", { n: m }))} · ${m * 4}px</span></div>`,
  );
  // The classes, read from utilities.css itself, under the comment that heads each group there.
  const css = readFileSync(join(impl, "utilities.css"), "utf8");
  const body = css.slice(css.indexOf("@layer"));
  const classes = [];
  let heading = "";
  for (const line of body.split("\n")) {
    const comment = line.match(/^\s*\/\*\s*(.+?)\s*\*\/\s*$/);
    if (comment) heading = comment[1];
    const rule = line.match(/^\s*\.([a-z0-9-]+)\s*\{\s*(.+?)\s*\}\s*$/);
    if (rule) classes.push({ heading, name: rule[1], decls: rule[2] });
  }
  const byHeading = [...new Set(classes.map((c) => c.heading))].map((h) => [h, classes.filter((c) => c.heading === h)]);
  const classLists = byHeading.map(([h, list]) => `<div class="stack gap-2"><p class="eyebrow">${esc(h)}</p>${descriptionList(list.map((c) => [`<code>.${esc(c.name)}</code>`, `<code>${esc(c.decls)}</code>`]))}</div>`);
  const box = (label) => `<span class="sample-box">${esc(label)}</span>`;
  const demos = workGrid(
    [
      `<p class="eyebrow">${esc(text("layout.stack"))}</p><div class="stack gap-2 sample">${box("1")}${box("2")}${box("3")}</div>`,
      `<p class="eyebrow">${esc(text("layout.row"))}</p><div class="row gap-2 sample">${box("1")}${box("2")}${box("3")}</div>`,
      `<p class="eyebrow">${esc(text("layout.grid"))}</p><div class="grid cols-3 gap-2 sample">${[1, 2, 3, 4, 5, 6].map((n) => box(String(n))).join("")}</div>`,
      `<p class="eyebrow">${esc(text("layout.grow"))}</p><div class="row gap-2 sample">${box("1")}<span class="sample-box grow">2</span>${box("3")}</div>`,
    ],
    { columns: 2, inPanel: true },
  );
  const content = [
    panel(text("layout.scale"), `<div class="stack gap-2">${scale.join("")}<p class="words">${esc(text("layout.inside", { values: space.inside.join(", ") }))}</p></div>`),
    panel(text("layout.demos"), demos, { flush: true }),
    panel(text("layout.classes"), `<div class="grid cols-2 gap-6 halves">${classLists.join("")}</div>`),
  ].join("\n");
  return page({ path: "layout.html", view: "layout", title: text("layout.title"), eyebrow: text("layout.eyebrow"), content });
}

/** Markup on several lines, one element to a line, an element holding only text kept on its own line whole. */
function indented(html) {
  const tokensOf = html.match(/<svg[\s\S]*?<\/svg>|<\/?[^>]+>|[^<]+/g) ?? [];
  const lines = [];
  let depth = 0;
  for (let i = 0; i < tokensOf.length; i++) {
    const t = tokensOf[i];
    const pad = "  ".repeat(depth);
    if (t.startsWith("</")) {
      depth = Math.max(0, depth - 1);
      lines.push("  ".repeat(depth) + t);
    } else if (t.startsWith("<svg") || t.endsWith("/>")) lines.push(pad + t);
    else if (t.startsWith("<")) {
      const next = tokensOf[i + 1];
      const after = tokensOf[i + 2];
      if (next !== undefined && !next.startsWith("<") && after?.startsWith("</")) {
        lines.push(pad + t + next + after);
        i += 2;
      } else if (next?.startsWith("</")) {
        lines.push(pad + t + next);
        i += 1;
      } else {
        lines.push(pad + t);
        depth++;
      }
    } else if (t.trim()) lines.push(pad + t.trim());
  }
  return lines.join("\n");
}

/**
 * Where SELF's frame with a top bar places a component it holds: across the top, beside the content or across the
 * foot. Such a component is drawn in a window, with the content it frames sketched in grey, so it is seen where it
 * goes.
 */
const PLACES = (() => {
  const frame = patterns.get("topbar-frame");
  const out = new Map();
  if (!frame) return out;
  let seenBody = false;
  for (const p of frame.anatomy) {
    if (p.part === "body") seenBody = true;
    if (p.type !== "component") continue;
    out.set(p.component, p.in === "frame" ? (seenBody ? "foot" : "top") : "side");
  }
  return out;
})();

/** Grey lines standing for content: what a frame or a bar frames, which the drawing is not about. */
const ghost = (n = 4) => `<div class="ghost" aria-hidden="true">${[70, 92, 54, 80, 66, 88].slice(0, n).map((w) => `<i style="inline-size: ${w}%"></i>`).join("")}</div>`;

const overPage = (def) => JSON.stringify([def.base, def.axes]).includes('"position":"page"') || def.anatomy.some((p) => defs.has(p.component) && overPage(defs.get(p.component)));

/** A drawing in its window: a frame component where the frame puts it, a pattern filling the window. */
function inWindow(name, html) {
  const place = PLACES.get(name);
  // A frame, or a composition that fills its height, takes a window of a screen's height edge to edge; a composition
  // that hugs sits on the page's ground with the page's inset, as in a screen.
  if (patterns.has(name)) {
    const p = patterns.get(name);
    const fills = Object.values(p.base ?? {})[0]?.height === "fill";
    return `<div class="window ${overPage(p) ? "window--over" : p.kind === "frame" || fills ? "window--pattern" : "window--composition"}">${html}</div>`;
  }
  if (place === "top") return `<div class="window window--top">${html}<div class="window-content">${ghost()}</div></div>`;
  if (place === "foot") return `<div class="window window--foot"><div class="window-content">${ghost(3)}</div>${html}</div>`;
  if (place === "side") return `<div class="window window--side">${html}<div class="window-content"><p class="window-title">${esc(text("window.title"))}</p>${ghost(8)}</div></div>`;
  return html;
}

function fontPreloads(prefix) {
  return fontFaces(system).filter((f) => f.subset === "latin").map((f) => `<link rel="preload" href="${prefix}self-web/fonts/${f.file}" as="font" type="font/woff2" crossorigin>`).join("\n");
}

/**
 * A drawing at a window's width (an example's `window`): its own document in a frame that wide, so the conditions on
 * the window's width apply to it as they would on a phone. site.js sizes the frame to what it draws and gives it the
 * page's mode and density.
 */
function atWidth(width, html, prefix, caption) {
  const doc = `<!doctype html><html lang="${LOCALE}" dir="ltr" data-mode="system" data-density="compact"><head><meta charset="utf-8">${fontPreloads(prefix)}<link rel="stylesheet" href="${prefix}self-web/self-web.min.css"><link rel="stylesheet" href="${prefix}self-web/themes.min.css"><link rel="stylesheet" href="${prefix}self-web/drawings.min.css"><link rel="stylesheet" href="${prefix}site.css"></head><body class="at-width">${html}</body></html>`;
  return `<div class="at-width-scroll"><iframe class="at-width-frame" style="inline-size: ${width}px" title="${esc(caption)}" srcdoc="${esc(doc)}"></iframe></div>`;
}

const PER_ROW = new Map([["page", 1], ["table-toolbar", 1], ["table-footer", 1], ["bulk-bar", 1], ["pagination", 2]]);

/** The page of one component or one pattern: its examples, axes, states, anatomy and markup. */
function definitionPage(name) {
  const def = defs.get(name);
  const isPattern = patterns.has(name);
  const root = def.anatomy.find((p) => !p.in).part;
  const wide = def.base?.[root]?.width === "fill";
  // A band across the window, or a pattern, takes the row; a frame part beside the content takes half of it.
  const placed = isPattern || PLACES.has(name);
  // A layer (a menu, a field's suggestions): three to a row.
  // A layer whose submenu opens beside its item needs room for both: two to a row.
  const beside = JSON.stringify(def.axes ?? []).includes('"inline-end"');
  // Columns that line up across rows (a table's) need the row's whole width, or the grid scrolls inside its tile.
  const tracked = Object.values(def.base ?? {}).some((st) => st?.columns?.tracks);
  const desktop = (def.examples ?? []).some((ex) => ex.window >= 1024);
  const rows = PER_ROW.get(name) ?? (isPattern || tracked || desktop || (placed && PLACES.get(name) !== "side") ? 1 : placed || wide || beside ? 2 : 3);
  const drawing = (use) => `<div class="drawing${layered(def) ? ` drawing--layer${overPage(def) ? "" : " drawing--fitted"}` : ""}${beside ? " drawing--beside" : ""}">${inWindow(name, markup(name, use, env))}</div>`;
  const tile = (caption, use) =>
    `<p class="eyebrow" dir="ltr">${esc(caption)}</p>${use.window ? atWidth(use.window, inWindow(name, markup(name, use, env)), "../", caption) : drawing(use)}`;
  const grid = (tiles) => workGrid(tiles, { inPanel: true, columns: Math.min(rows, tiles.length) });
  const cells = isPattern ? (def.examples ?? []).map((ex) => ({ caption: ex.example, use: ex })) : cellsOf(def);
  const examples = (def.examples ?? []).map((ex) => tile(ex.example, ex));
  // cellsOf gives the examples, then each axis value, then each state, in that order and with those captions.
  const rest = cells.slice(examples.length);
  const axes = (def.axes ?? []).map((ax) => {
    const values = Object.keys(ax.values);
    const mine = rest.splice(0, values.length);
    return `<div class="stack gap-4"><p class="eyebrow" dir="ltr">${esc(text("components.axis", { axis: ax.axis }))}</p>${grid(
      mine.map((c, i) => tile(`${values[i]}${values[i] === ax.default ? ` ${text("components.default")}` : ""}`, c.use)),
    )}</div>`;
  });
  const states = isPattern ? [] : (def.states ?? []).map((s, i) => tile(text("components.state", { state: s.state }), rest[i].use));
  const anatomy = descriptionList(
    def.anatomy.map((p) => {
      const where = p.in ? text("components.partIn", { type: p.type, parent: p.in }) : text("components.part", { type: p.type });
      return [`<code>${esc(p.part)}</code>`, esc(where + (p.repeat ? text("components.repeats", { input: p.repeat }) : "") + (p.optional ? text("components.optional") : "")) + (p.description ? ` · ${words(p.description)}` : "")];
    }),
  );
  const first = cells[0]?.use ?? {};
  const sections = [
    examples.length ? panel(text("components.examples"), grid(examples), { flush: true }) : "",
    axes.length ? panel(text("components.axes"), `<div class="stack gap-6">${axes.join("")}</div>`) : "",
    states.length ? panel(text("components.states"), grid(states), { flush: true }) : "",
    panel(text("components.anatomy"), anatomy),
    panel(text("components.markup"), `<pre class="code" tabindex="0"><code>${esc(indented(markup(name, first, env)))}</code></pre>`),
  ].filter(Boolean);
  if (isPattern) {
    const kind = patterns.get(name).kind;
    return page({ path: `patterns/${name}.html`, view: "patterns", title: titleOf(name), eyebrow: text(`patterns.kind.${kind}`), lead: def.description ?? "", content: sections.join("\n"), sidebar: patternNav(name, "../") });
  }
  const path = `components/${name}.html`;
  return page({ path, view: "components", title: titleOf(name), eyebrow: groupOf.get(name), lead: def.description ?? "", content: sections.join("\n"), sidebar: componentNav(name, "../") });
}

/** The patterns SELF Web draws, by kind: frames, compositions, then behaviors with parts. */
const patternGroups = ["frame", "composition", "behavior"]
  .map((kind) => ({ kind, names: [...patterns.values()].filter((p) => p.kind === kind).map((p) => p.name) }))
  .filter((g) => g.names.length);

/** The sidebar of the pattern pages: a Nav item per pattern, under its kind. */
const patternNav = (current, prefix) =>
  `<nav class="stack gap-4" aria-label="${esc(text("patterns.list"))}">${patternGroups
    .map(
      (g) => `<div class="stack gap-2"><p class="eyebrow px-2">${esc(text(`patterns.kind.${g.kind}`))}</p><ul class="stack" role="list">${g.names
        .map((n) => `<li>${navItem(`${prefix}patterns/${n}.html`, titleOf(n), n === current)}</li>`)
        .join("")}</ul></div>`,
    )
    .join("")}</nav>`;

const indexList = (names) =>
  `<ul class="index-list">${names.map((n) => `<li><a class="index-name" href="${n}.html">${esc(titleOf(n))}</a></li>`).join("")}</ul>`;

function patternsIndex() {
  const content = patternGroups.map((g) => panel(text(`patterns.kind.${g.kind}`), indexList(g.names), { flush: true })).join("\n");
  return page({ path: "patterns/index.html", view: "patterns", title: text("patterns.title"), eyebrow: text("patterns.eyebrow"), content, sidebar: patternNav(null, "../") });
}

function componentsIndex() {
  const content = groups.map((g) => panel(g.title, indexList(g.names), { flush: true })).join("\n");
  return page({ path: "components/index.html", view: "components", title: text("components.title"), eyebrow: text("components.eyebrow"), content, sidebar: componentNav(null, "../") });
}

function iconsPage() {
  const glyphs = Object.keys(icons.glyphs).sort();
  const tiles = glyphs.map((g) => `<div class="row gap-4">${iconSvg(icons, g, { class: "glyph" })}<code dir="ltr">${esc(g)}</code></div>`);
  const lead = text("icons.lead", { count: formatCount.format(glyphs.length), source: icons.source?.name ?? "", version: icons.source?.version ?? "" });
  return page({ path: "icons.html", view: "icons", title: text("icons.title"), eyebrow: text("icons.eyebrow"), lead, content: workGrid(tiles) });
}

// ---- Writing the site ----------------------------------------------------------------------------------------------

const out = resolve(process.argv[2] ?? join(here, "dist"));
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "components"), { recursive: true });
mkdirSync(join(out, "patterns"), { recursive: true });
// The current release, built by SELF Web's own build, which stops when a file is older than the definition.
execFileSync(process.execPath, [join(impl, "tools", "build.mjs"), join(out, "self-web")], { stdio: "inherit" });
const pages = {
  "index.html": overview(),
  "tokens.html": tokensPage(),
  "palettes.html": palettesPage(),
  "type.html": typePage(),
  "layout.html": layoutPage(),
  "icons.html": iconsPage(),
  "components/index.html": componentsIndex(),
  ...Object.fromEntries(componentFiles.map((d) => [`components/${d.name}.html`, definitionPage(d.name)])),
  "patterns/index.html": patternsIndex(),
  ...Object.fromEntries([...patterns.keys()].map((n) => [`patterns/${n}.html`, definitionPage(n)])),
};
for (const [path, html] of Object.entries(pages)) writeFileSync(join(out, path), html);
for (const f of ["site.css", "site.js"]) writeFileSync(join(out, f), readFileSync(join(here, f), "utf8"));
writeFileSync(join(out, "icon.svg"), readFileSync(join(repo, "brand", "icons", "self.svg"), "utf8"));
console.log(`wrote ${Object.keys(pages).length} pages to ${out}`);
