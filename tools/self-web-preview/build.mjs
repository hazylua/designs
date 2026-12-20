// The SELF Web preview: a static site that shows what the @hazylua/self-web package gives a page, drawn with nothing but
// that package. Its tokens with their values in every context, the palettes its colors come from, its type, its spacing
// and layout classes, every component with its examples, axes, states, anatomy and markup, and the icon catalog.
// Tooling, not part of any definition: plain Node 20 or later, no dependencies.
//
//   node tools/self-web-preview/build.mjs [folder]    writes the site to <folder> (default: tools/self-web-preview/dist/)
//
// Every page is written from SELF's definition and SELF Web's own generators, so the site follows each release with no
// change here. The site carries its own copy of the current release (self-web/self-web.min.css and its fonts), built by
// SELF Web's build, so it works from any folder and any static host. Its own stylesheet, site.css, only places the
// frame and the samples, with SELF's tokens and utilities; every control, table, list and card on it is a SELF
// component in SELF Web's markup.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { definitionFiles } from "../../systems/self/tools/definitions.mjs";
import { spaceRule } from "../../systems/self/tools/space.mjs";
import { catalogue, cellsOf, layered } from "../../systems/self/impl/html-css-js/tools/gallery.mjs";
import { cssValue, fontFaces, LAYERS, resolved } from "../../systems/self/impl/html-css-js/tools/generate.mjs";
import { iconSvg, markup } from "../../systems/self/impl/html-css-js/tools/markup.mjs";
import { patternAsDef } from "../../systems/self/impl/html-css-js/tools/components.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..", "..");
const system = join(repo, "systems", "self");
const impl = join(system, "impl", "html-css-js");

// The site's own text, by identifier.
const LOCALE = "en";
const MESSAGES = {
  "site.name": "self web",
  "site.title": "SELF Web {version}",
  "site.status": "SELF {version}, drawn by SELF Web {version}. Every page is written from SELF's definition.",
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
  "patterns.lead": "SELF's frames and compositions with parts, drawn by components.css as it draws a component: each pattern is a scope of its own, its regions holding the components an example places there.",
  "patterns.list": "All patterns",
  "patterns.kind.frame": "Frames",
  "patterns.kind.composition": "Compositions",
  "patterns.kind.behavior": "Behaviors",
  "window.title": "Transactions",
  "overview.eyebrow": "SELF {version} · @hazylua/self-web",
  "overview.title": "SELF Web",
  "overview.lead": "SELF in plain HTML and CSS: its tokens as custom properties, its fonts, the page's text and ground, spacing and layout classes, and every component, all written from SELF's definition. This site is drawn with the package alone.",
  "overview.components": "Components",
  "overview.tokens": "Tokens",
  "overview.tones": "Palette tones",
  "overview.icons": "Icons",
  "overview.use": "Link it",
  "overview.useWords": "One file holds the whole package. The folder named by a version never changes; the folder above it always holds the current release. The fonts sit beside each file.",
  "overview.scopes": "Mode and density",
  "overview.scopesWords": "Set either attribute on any element and everything inside follows it. The controls at the foot of the sidebar set them on this page.",
  "overview.files": "Files",
  "overview.layers": "Cascade layers",
  "overview.layersWords": "First to last. A page's own CSS, outside any layer, wins over all of them.",
  "overview.notYet": "Not drawn yet",
  "overview.notYetWords": "Nothing behaves yet: menus, the popover, the dialog, the drawer, tabs and the slider need a script, and a page sets their states and ARIA attributes itself. Every state shows here by its data-<state> attribute.",
  "files.self-web.css": "The layer order, then the five files below",
  "files.tokens.css": "Every token as a custom property with its SELF name, typed with @property where CSS has a type for it",
  "files.fonts.css": "@font-face for each family and weight SELF's components use, font-display optional",
  "files.base.css": "The page's text and ground",
  "files.components.css": "Every component, core and extensions, on data-scope and data-part markup",
  "files.utilities.css": "Spacing and layout classes",
  "files.self-web.min.css": "All of the above in one file",
  "scope.mode": "light, dark, or system, which follows the reader's setting. Light by default.",
  "scope.density": "compact for tools, roomy for conversation. Compact by default.",
  "layer.self.tokens": "Every token, and one scope per mode and density",
  "layer.self.base": "The page's text and ground",
  "layer.self.components": "Every component",
  "layer.self.utilities": "Spacing and layout classes",
  "tokens.eyebrow": "tokens.css",
  "tokens.title": "Tokens",
  "tokens.lead": "Every token is a custom property with its SELF name: `color-bg` is `--color-bg`. A token that changes with the mode or the density shows each value; the swatches are drawn by the package in each mode. Palette tones are on their own page.",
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
  "palettes.eyebrow": "palettes.json · color-palette-*",
  "palettes.title": "Palettes",
  "palettes.lead": "Every color in SELF is a tone of one of these palettes, made by the palette generator. A tone is `--color-palette-<palette>-<tone>`, 0 black to 100 white. Each role below names the tone it takes in each mode.",
  "palettes.source": "From {source}",
  "palettes.derived": "From the {from} palette",
  "palettes.roles": "Roles",
  "palettes.role": "Role",
  "palettes.tone": "{palette} {tone}",
  "type.eyebrow": "font-* · size-type-* · line-height-type-* · tracking-type-*",
  "type.title": "Type",
  "type.lead": "Four families and six steps. Each step has a size, a line height and a letter spacing; large type is set closer, reading sizes stay at 0.",
  "type.families": "Families",
  "type.steps": "Steps",
  "type.faces": "{count} faces served from fonts/",
  "type.sample": "Quiet surfaces, compact and exact",
  "type.pangram": "The five boxing wizards jump quickly. 0123456789",
  "type.step": "{size} · line height {leading} · tracking {tracking}",
  "layout.eyebrow": "utilities.css",
  "layout.title": "Space and layout",
  "layout.lead": "Every space is a multiple of `size-space`, {unit}. Only the multiples allowed between components have classes; the ones a component uses only inside itself have none. Padding and gaps follow the writing direction, and there are no margin classes: a parent spaces its children.",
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
  "components.lead": "Every component in SELF, drawn by components.css on the markup SELF Web's markup.mjs writes. Open one for its examples, each value of each axis, each state, its anatomy and its markup.",
  "components.extension": "Extension: {name}",
  "components.other": "Components",
  "components.examples": "Examples",
  "components.axes": "Axes",
  "components.states": "States",
  "components.anatomy": "Anatomy",
  "components.markup": "Markup",
  "components.markupWords": "The first example, as SELF Web's markup.mjs writes it.",
  "components.axis": "data-{axis}",
  "components.default": "(default)",
  "components.state": "data-{state}",
  "components.part": "{type}",
  "components.partIn": "{type} in {parent}",
  "components.repeats": ", one per {input}",
  "components.optional": ", optional",
  "components.list": "All components",
  "summary.amount": "Shows a sum of money, its sign and tone by which way it went.",
  "summary.bulk-bar": "Acts on the rows chosen in a table.",
  "summary.button": "Runs an action, or goes somewhere with the look of one.",
  "summary.category": "Names a category in its series color.",
  "summary.chart": "Shows how one value changed over time.",
  "summary.checkbox": "Turns one option on or off.",
  "summary.chip": "Tags something with a short word.",
  "summary.delta": "Shows how much a figure rose or fell.",
  "summary.data-bar": "Draws a magnitude in a table cell, beside its number.",
  "summary.date-range": "Picks the span of time a screen shows.",
  "summary.description-list": "Lists the details of one thing, a label beside each value.",
  "summary.dialog": "Stops the page until a decision is made.",
  "summary.dot": "Marks a status with a colored dot and a word.",
  "summary.drawer": "Opens details beside the page without leaving it.",
  "summary.empty-state": "Says what is missing when a region has nothing to show.",
  "summary.field": "Labels one control and says what went wrong with it.",
  "summary.filter-chip": "Shows one filter in force, and removes it.",
  "summary.filter-menu": "Picks the values of one filter, applied together.",
  "summary.fieldset": "Groups related fields under one heading.",
  "summary.link": "Goes somewhere, named in a few words of the text around it.",
  "summary.menu-item": "One choice in a menu.",
  "summary.menu": "Lists actions that open from a button.",
  "summary.meter": "Shows a share of a whole, such as disk used.",
  "summary.nav-item": "One place in a tool's sidebar.",
  "summary.notice": "Tells the reader something that needs their attention.",
  "summary.output": "Holds generated text to copy, such as a command.",
  "summary.pagination": "Moves a long table a page at a time.",
  "summary.panel": "Frames one region of a tool under a title.",
  "summary.popover": "Explains something in a few words, opened on demand.",
  "summary.prompt": "Asks for one value on a command line and takes it on Enter.",
  "summary.radio-group": "Picks one of a few options, all shown.",
  "summary.radio": "One option of a radio group.",
  "summary.segmented": "Switches between a few views or ranges.",
  "summary.slider": "Sets a value along a range.",
  "summary.spark": "Shows a trend beside the number it belongs to.",
  "summary.stat": "Shows one key figure and how it changed.",
  "summary.statusarea": "Holds at most one status message in a fixed place.",
  "summary.switch": "Turns a setting on or off, taking effect at once.",
  "summary.sync-status": "Says where the data comes from and how fresh it is.",
  "summary.tab-bar-item": "One place in a phone's tab bar.",
  "summary.tab-bar": "Holds a tool's places along the bottom of a phone.",
  "summary.tab": "One view of a tool, with its own address.",
  "summary.table": "Compares values across rows and columns.",
  "summary.table-detail": "Shows what an open table row holds beyond its cells.",
  "summary.table-footer": "Says how many rows a table holds and pages through them.",
  "summary.table-toolbar": "Searches, filters and acts on a whole table.",
  "summary.tabs": "Moves between the views of a tool.",
  "summary.text-control": "Takes text: one line, several lines, or a choice from a list.",
  "summary.timeline": "Lists events in the order they happened.",
  "summary.upload": "Takes a file, chosen or dropped.",
  "summary.veil": "Covers a region while its content changes.",
  "summary.wordmark": "Names the tool and links home.",
  "summary.work-area": "Holds a spot for something that needs JavaScript or more setup.",
  "summary.work-grid-tile": "One cell of a work grid.",
  "summary.work-grid": "Lays things side by side to compare them.",
  "summary.composer": "Where a chat message is written and sent.",
  "summary.conversation": "The column of a chat, its turns in order.",
  "summary.message-meta": "Notes a change in a conversation, such as a new model.",
  "summary.message": "One turn of a chat.",
  "icons.eyebrow": "icons/catalog.json",
  "icons.title": "Icons",
  "icons.lead": "{count} glyphs from {source} {version}, drawn on a {grid} grid at the stroke `size-icon-stroke` gives. A component names the glyph it shows; markup.mjs writes it as inline SVG.",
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
const env = { defs, icons };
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
<script>
  // The reader's mode and density, set before the first paint so nothing changes after it.
  for (const name of ["mode", "density"]) { const v = localStorage.getItem("self-web-preview." + name); if (v) document.documentElement.setAttribute("data-" + name, v); }
</script>
${fontFaces(system).filter((f) => f.subset === "latin").map((f) => `<link rel="preload" href="${prefix}self-web/fonts/${f.file}" as="font" type="font/woff2" crossorigin>`).join("\n")}
<link rel="stylesheet" href="${prefix}self-web/self-web.min.css">
<link rel="stylesheet" href="${prefix}site.css">
</head>
<body>
<div class="frame">
<aside class="frame-sidebar">
  <div class="frame-side-top">
    <div class="frame-side-head row gap-2 px-2">
      <a ${part("wordmark", "container")} href="${prefix}index.html"><span ${part("wordmark", "hazy")} dir="ltr">hazy</span><span ${part("wordmark", "lua")} dir="ltr">lua</span><span ${part("wordmark", "scheme")} dir="ltr">://</span><span ${part("wordmark", "name")} dir="ltr">${esc(text("site.name"))}</span></a>
      ${chip(version, { technical: true })}
    </div>
    ${views}
${sidebar ? `    ${sidebar}\n` : ""}  </div>
  <div class="frame-side-foot stack gap-2">
    ${segmented("mode", ["light", "dark", "system"], "system")}
    ${segmented("density", ["compact", "roomy"], "compact")}
    <p class="frame-status">${esc(text("site.status", { version }))} <a href="https://github.com/hazylua/designs/tree/main/systems/self/impl/html-css-js">${esc(text("site.source"))}</a></p>
  </div>
</aside>
<main class="frame-main stack gap-6">
  <header class="stack gap-2">
    <p class="eyebrow">${esc(eyebrow)}</p>
    <h1 class="page-title">${esc(title)}</h1>
    <p class="lead">${words(lead)}</p>
  </header>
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
const paletteTokens = tokenNames.filter((n) => n.startsWith("color-palette-"));
const hostedAt = `https://hazylua.dev/designs/systems/self/impl/html-css-js/${version}/self-web.min.css`;

function overview() {
  const stats = [
    [text("overview.components"), componentFiles.length],
    [text("overview.tokens"), tokenNames.length],
    [text("overview.tones"), paletteTokens.length],
    [text("overview.icons"), Object.keys(icons.glyphs).length],
  ];
  const files = ["self-web.css", "tokens.css", "fonts.css", "base.css", "components.css", "utilities.css", "self-web.min.css"];
  const content = [
    `<div class="grid cols-4 gap-4 stats">${stats.map(([l, v]) => stat(l, formatCount.format(v))).join("")}</div>`,
    panel(
      text("overview.use"),
      `<div class="stack gap-4"><p class="words">${esc(text("overview.useWords"))}</p>${output(`<link rel="stylesheet" href="${hostedAt}">`)}${output(`<html lang="en" data-mode="system" data-density="compact">`)}</div>`,
    ),
    `<div class="grid cols-2 gap-6 halves">${panel(
      text("overview.scopes"),
      `<div class="stack gap-4"><p class="words">${esc(text("overview.scopesWords"))}</p>${descriptionList(tokens.modifiers.map((m) => [`<code>data-${m.name}</code>`, esc(text(`scope.${m.name}`))]))}</div>`,
    )}${panel(text("overview.layers"), `<div class="stack gap-4"><p class="words">${esc(text("overview.layersWords"))}</p>${descriptionList(LAYERS.map((l) => [`<code>${l}</code>`, esc(text(`layer.${l}`))]))}</div>`)}</div>`,
    panel(text("overview.files"), descriptionList(files.map((f) => [`<code>${f}</code>`, esc(text(`files.${f}`))]))),
    panel(text("overview.notYet"), `<p class="words">${esc(text("overview.notYetWords"))}</p>`),
  ].join("\n");
  return page({ path: "index.html", view: "overview", title: text("overview.title"), eyebrow: text("overview.eyebrow", { version }), lead: text("overview.lead"), content });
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
  return page({ path: "tokens.html", view: "tokens", title: text("tokens.title"), eyebrow: text("tokens.eyebrow"), lead: text("tokens.lead"), content: sections.join("\n") });
}

function palettesPage() {
  const tonesOf = (p) =>
    paletteTokens
      .filter((n) => n.startsWith(`color-palette-${p}-`) && /^\d+$/.test(n.slice(`color-palette-${p}-`.length)))
      .map((n) => ({ name: n, tone: Number(n.slice(`color-palette-${p}-`.length)), hex: tokens.all[n].$value.hex }))
      .sort((a, b) => a.tone - b.tone);
  // A tone is light or dark by its own number, so its words take the palette's far end for contrast.
  const tile = (t) => `<div class="tone stack gap-2" style="background: var(--${t.name}); color: var(--color-palette-neutral-${t.tone >= 60 ? 2 : 100})"><span class="tone-number">${t.tone}</span><span class="tone-hex" dir="ltr">${esc(t.hex)}</span></div>`;
  const sections = Object.entries(palettes.palettes)
    .map(([p, def]) => {
      const tones = tonesOf(p);
      if (!tones.length) return "";
      const from = def.source ? text("palettes.source", { source: def.source }) : text("palettes.derived", { from: def.from });
      return panel(p, `<div class="stack gap-4"><p class="words" dir="ltr">${esc(from)}</p><div class="tones">${tones.map(tile).join("")}</div></div>`, { id: p });
    })
    .filter(Boolean);
  const modes = Object.keys(Object.values(palettes.roles)[0] ?? {});
  const roles = table({
    caption: text("tokens.count", { count: formatCount.format(Object.keys(palettes.roles).length) }),
    head: [text("palettes.role"), ...modes.map((m) => text(`mode.${m}`))],
    rows: Object.entries(palettes.roles).map(([role, by]) => ({
      name: `--${role}`,
      cells: modes.map((m) => ({ text: text("palettes.tone", { palette: by[m][0], tone: by[m][1] }), swatch: `<span class="swatch" data-mode="${m}" style="background: var(--${role})" aria-hidden="true"></span>` })),
    })),
  });
  sections.push(panel(text("palettes.roles"), roles, { id: "roles" }));
  return page({ path: "palettes.html", view: "palettes", title: text("palettes.title"), eyebrow: text("palettes.eyebrow"), lead: text("palettes.lead"), content: sections.join("\n") });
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
    panel(text("type.families"), `<div class="stack gap-6"><p class="words">${esc(text("type.faces", { count: formatCount.format(faces.length) }))}</p>${families.join("")}</div>`),
    panel(text("type.steps"), `<div class="stack gap-6">${steps.join("")}</div>`),
  ].join("\n");
  return page({ path: "type.html", view: "type", title: text("type.title"), eyebrow: text("type.eyebrow"), lead: text("type.lead"), content });
}

function layoutPage() {
  if (space.problems.length) throw new Error(space.problems.join("; "));
  const unit = shown(tokens.all["size-space"]);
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
  return page({ path: "layout.html", view: "layout", title: text("layout.title"), eyebrow: text("layout.eyebrow"), lead: text("layout.lead", { unit }), content });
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

/** A drawing in its window: a frame component where the frame puts it, a pattern filling the window. */
function inWindow(name, html) {
  const place = PLACES.get(name);
  // A frame, or a composition that fills its height, takes a window of a screen's height edge to edge; a composition
  // that hugs sits on the page's ground with the page's inset, as in a screen.
  if (patterns.has(name)) {
    const p = patterns.get(name);
    const fills = Object.values(p.base ?? {})[0]?.height === "fill";
    return `<div class="window window--pattern${p.kind === "composition" && !fills ? " window--composition" : ""}">${html}</div>`;
  }
  if (place === "top") return `<div class="window window--top">${html}<div class="window-content">${ghost()}</div></div>`;
  if (place === "foot") return `<div class="window window--foot"><div class="window-content">${ghost(3)}</div>${html}</div>`;
  if (place === "side") return `<div class="window window--side">${html}<div class="window-content"><p class="window-title">${esc(text("window.title"))}</p>${ghost(8)}</div></div>`;
  return html;
}

/**
 * A drawing at a window's width (an example's `window`): its own document in a frame that wide, so the conditions on
 * the window's width apply to it as they would on a phone. site.js sizes the frame to what it draws and gives it the
 * page's mode and density.
 */
function atWidth(width, html, prefix, caption) {
  const doc = `<!doctype html><html lang="${LOCALE}" dir="ltr" data-mode="system" data-density="compact"><head><meta charset="utf-8"><link rel="stylesheet" href="${prefix}self-web/self-web.min.css"><link rel="stylesheet" href="${prefix}site.css"></head><body class="at-width">${html}</body></html>`;
  return `<iframe class="at-width-frame" style="inline-size: ${width}px" title="${esc(caption)}" srcdoc="${esc(doc)}"></iframe>`;
}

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
  const rows = isPattern || tracked || (placed && PLACES.get(name) !== "side") ? 1 : placed || wide || beside ? 2 : layered(def) ? 3 : null;
  const drawing = (use) => `<div class="drawing${layered(def) ? " drawing--layer" : ""}${beside ? " drawing--beside" : ""}">${inWindow(name, markup(name, use, env))}</div>`;
  const tile = (caption, use) =>
    `<p class="eyebrow" dir="ltr">${esc(caption)}</p>${use.window ? atWidth(use.window, inWindow(name, markup(name, use, env)), "../", caption) : drawing(use)}`;
  const grid = (tiles) => workGrid(tiles, { inPanel: true, ...(rows ? { columns: rows } : {}) });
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
    panel(text("components.markup"), `<div class="stack gap-4"><p class="words">${esc(text("components.markupWords"))}</p><pre class="code" tabindex="0"><code>${esc(indented(markup(name, first, env)))}</code></pre></div>`),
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

/** The patterns, by kind, each a name that opens its page and its description's first sentence. */
function patternsIndex() {
  const item = (n) => `<li class="index-item"><a class="index-name" href="${n}.html">${esc(titleOf(n))}</a><p class="words">${words((patterns.get(n).description ?? "").split(/(?<=\.)\s/)[0])}</p></li>`;
  const content = patternGroups.map((g) => panel(text(`patterns.kind.${g.kind}`), `<ul class="index-list">${g.names.map(item).join("")}</ul>`, { flush: true })).join("\n");
  return page({ path: "patterns/index.html", view: "patterns", title: text("patterns.title"), eyebrow: text("patterns.eyebrow"), lead: text("patterns.lead"), content, sidebar: patternNav(null, "../") });
}

/**
 * The components, grouped as SELF groups them: each a name that opens its page and one line on what it is for, as
 * design systems' indexes list them. The demos are on each component's page, at a size they fit.
 */
function componentsIndex() {
  const item = (n) => {
    const def = defs.get(n);
    const summary = MESSAGES[`summary.${n}`] ?? (def.description ?? "").split(/(?<=\.)\s/)[0];
    return `<li class="index-item"><a class="index-name" href="${n}.html">${esc(titleOf(n))}</a><p class="words">${words(summary)}</p></li>`;
  };
  const content = groups.map((g) => panel(g.title, `<ul class="index-list">${g.names.map(item).join("")}</ul>`, { flush: true })).join("\n");
  return page({ path: "components/index.html", view: "components", title: text("components.title"), eyebrow: text("components.eyebrow"), lead: text("components.lead"), content, sidebar: componentNav(null, "../") });
}

function iconsPage() {
  const glyphs = Object.keys(icons.glyphs).sort();
  const tiles = glyphs.map((g) => `<div class="row gap-4">${iconSvg(icons, g, { class: "glyph" })}<code dir="ltr">${esc(g)}</code></div>`);
  const lead = text("icons.lead", { count: formatCount.format(glyphs.length), source: icons.source?.name ?? "", version: icons.source?.version ?? "", grid: icons.grid ?? 24 });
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
console.log(`wrote ${Object.keys(pages).length} pages to ${out}`);
