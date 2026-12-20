// examples/components.html: every component SELF Web draws, in the groups and order of SELF's specification (STYLES.md,
// Components), each with its examples, each value of each axis and each state, drawn by components.css on the markup
// tools/markup.mjs writes. Tooling, not part of the definition: plain Node 20 or later, no dependencies.
//
// The page is a still: a state is shown by its data-<state> attribute, never by moving the pointer, and nothing on it
// behaves yet. Its own frame is drawn with utilities.css and SELF's tokens.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { definitionFiles } from "../../../tools/definitions.mjs";
import { markup } from "./markup.mjs";

// The page's own text, by identifier.
const LOCALE = "en";
const MESSAGES = {
  title: "SELF Web: components",
  heading: "Components",
  intro: "Every component in SELF, drawn by components.css from its definition: its examples, each value of each axis, and each state. A state is shown by its data-<state> attribute; nothing here behaves yet.",
  mode: "Mode",
  density: "Density",
  index: "Components",
  extension: "Extension: {name}",
  other: "Components",
  default: "(default)",
  state: "state: {name}",
};
const message = (id, values = {}) => MESSAGES[id].replace(/\{([a-z]+)\}/g, (_, k) => values[k]);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A component's description, with its `code` spans. */
const words = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The specification's component groups, in order, as [{ title, names }]. */
export function catalogue(styles) {
  const start = styles.search(/^## \d+\. Components\s*$/m);
  if (start < 0) return [];
  const lines = styles.slice(start).split("\n").slice(1);
  const end = lines.findIndex((l) => /^## /.test(l));
  const groups = [];
  for (const line of end < 0 ? lines : lines.slice(0, end)) {
    const heading = line.match(/^### (.+)$/);
    if (heading) groups.push({ title: heading[1].trim(), names: [] });
    const named = line.match(/^(?:- )?\*\*([^*]+?)\.?\*\*/);
    if (named && groups.length) groups.at(-1).names.push(slugOf(named[1]));
  }
  return groups;
}

/**
 * What one component shows: its examples, then each axis value, then each state, as [{ caption, use }]. A value or a
 * state is drawn on the first example, so it has the example's words, items and the state that opens it.
 */
export function cellsOf(def) {
  const out = (def.examples ?? []).map((ex) => ({ caption: ex.example, use: ex }));
  const { example, ...first } = def.examples?.[0] ?? {};
  const with_ = (change) => ({ ...first, ...change, picks: { ...first.picks, ...change.picks }, states: [...(first.state ? [first.state] : []), ...(change.states ?? [])], state: undefined });
  for (const ax of def.axes ?? [])
    for (const v of Object.keys(ax.values)) out.push({ caption: `${ax.axis}: ${v}${v === ax.default ? ` ${message("default")}` : ""}`, use: with_(ax.per ? { per: { [ax.axis]: v } } : { picks: { [ax.axis]: v } }) });
  for (const s of def.states ?? []) out.push({ caption: message("state", { name: s.state }), use: with_({ states: [s.state] }) });
  return out;
}

const STYLE = `  /* The page's own frame, outside SELF's layers, drawn with SELF's tokens. */
  body { margin: 0; }
  p, h1, h2, h3, figure, ul { margin: 0; }
  ul { padding: 0; list-style: none; }
  .label { font-family: var(--font-mono); font-size: var(--size-type-meta); line-height: 1; letter-spacing: 0.06em; text-transform: uppercase; color: var(--color-text-muted); }
  .title { font-family: var(--font-display); font-size: var(--size-type-display); line-height: 1; font-weight: 400; letter-spacing: calc(var(--tracking-type-display) * 1em); }
  .name { font-family: var(--font-display); font-size: var(--size-type-title); line-height: 1; font-weight: 400; letter-spacing: calc(var(--tracking-type-title) * 1em); }
  .words { max-inline-size: 72ch; color: var(--color-text-muted); line-height: var(--line-height-type-body); }
  .words code { font-family: var(--font-mono); font-size: 0.9em; }
  .group { border-block-start: 1px solid var(--color-border); padding-block-start: calc(8 * var(--size-space)); }
  .cells { grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); }
  .cells--wide { grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); }
  .cells--band { grid-template-columns: 1fr; }
  /* A drawing holds what it draws: a layer placed against the page or its anchor stays inside it. */
  .drawing { contain: layout; display: flex; align-items: flex-start; min-block-size: 48px; }
  .drawing--layer { min-block-size: 280px; }
  nav a { color: inherit; }`;

/** Components that draw a layer (anchored, or over the page), which a drawing gives room to. */
export const layered = (def) => Object.values(def.base ?? {}).some((s) => s.position === "page" || s.position === "anchored") || (def.axes ?? []).some((ax) => Object.values(ax.values).some((v) => Object.values(v.look ?? {}).some((s) => s.position === "page" || s.position === "anchored")));

/** The page, for SELF at `root`. */
export function galleryHtml(root, version) {
  const files = definitionFiles(root, "components");
  const defs = new Map(files.map((d) => [d.name, JSON.parse(readFileSync(join(root, d.file), "utf8"))]));
  const icons = JSON.parse(readFileSync(join(root, "icons", "catalog.json"), "utf8"));
  const env = { defs, icons };
  const groups = catalogue(readFileSync(join(root, "STYLES.md"), "utf8"))
    .map((g) => ({ title: g.title, names: g.names.filter((n) => defs.has(n)) }))
    .filter((g) => g.names.length);
  // An extension's components, and any the specification does not name, follow in groups of their own.
  const named = new Set(groups.flatMap((g) => g.names));
  for (const f of files) {
    if (named.has(f.name)) continue;
    const title = f.extension ? message("extension", { name: f.extension }) : message("other");
    if (groups.at(-1)?.title !== title) groups.push({ title, names: [] });
    groups.at(-1).names.push(f.name);
  }

  const component = (name, group) => {
    const def = defs.get(name);
    const root = def.anatomy.find((p) => !p.in).part;
    // A part of the window's frame, such as a top bar or a sidebar, answers to the window's width: a band across it
    // takes a row to itself, and anything else of the frame a wide cell.
    const framing = (def.conditions ?? []).some((c) => c.when["window-below"] !== undefined);
    const band = framing && def.base?.[root]?.width === "fill";
    const wide = framing || def.base?.[root]?.width === "fill";
    const cells = cellsOf(def)
      .map((c) => `<li class="stack gap-2"><p class="label">${esc(c.caption)}</p><div class="drawing${layered(def) ? " drawing--layer" : ""}">${markup(name, c.use, env)}</div></li>`)
      .join("\n        ");
    return `    <section class="stack gap-block" id="${name}" aria-labelledby="h-${name}">
      <header class="stack gap-2">
        <p class="label">${esc(group)}</p>
        <h2 class="name" id="h-${name}">${esc(name.charAt(0).toUpperCase() + name.slice(1).replace(/-/g, " "))}</h2>
        <p class="words">${words(def.description ?? "")}</p>
      </header>
      <ul class="grid gap-6 cells${band ? " cells--band" : wide ? " cells--wide" : ""}">
        ${cells}
      </ul>
    </section>`;
  };

  const index = groups.map((g) => `<li class="stack gap-1"><p class="label">${esc(g.title)}</p><p>${g.names.map((n) => `<a href="#${n}">${esc(n)}</a>`).join(", ")}</p></li>`).join("\n        ");
  const body = groups.map((g) => `  <div class="group stack gap-section">\n${g.names.map((n) => component(n, g.title)).join("\n")}\n  </div>`).join("\n");
  return `<!doctype html>
<!-- SELF ${version}: every component, drawn by SELF Web's components.css.
     Written by tools/generate.mjs from SELF's definition. Do not edit: change the definition and write it again. -->
<html lang="${LOCALE}" dir="ltr" data-mode="system" data-density="compact">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(message("title"))}</title>
<link rel="stylesheet" href="../self-web.css">
<style>
${STYLE}
</style>
</head>
<body>
<main class="stack gap-section p-8">
  <header class="stack gap-block">
    <div class="stack gap-2">
      <p class="label">SELF ${esc(version)} · SELF Web</p>
      <h1 class="title">${esc(message("heading"))}</h1>
      <p class="words">${esc(message("intro"))}</p>
    </div>
    <form class="row wrap gap-4" id="view">
      <label class="row gap-2"><span class="label">${esc(message("mode"))}</span> <select name="mode"><option value="system">system</option><option value="light">light</option><option value="dark">dark</option></select></label>
      <label class="row gap-2"><span class="label">${esc(message("density"))}</span> <select name="density"><option value="compact">compact</option><option value="roomy">roomy</option></select></label>
    </form>
    <nav aria-label="${esc(message("index"))}">
      <ul class="grid gap-4 cells">
        ${index}
      </ul>
    </nav>
  </header>
${body}
</main>
<script>
  // The mode and density scopes, set on the whole page.
  for (const select of document.querySelectorAll("#view select"))
    select.addEventListener("change", () => document.documentElement.setAttribute("data-" + select.name, select.value));
</script>
</body>
</html>
`;
}
