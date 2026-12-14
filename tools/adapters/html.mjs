// An HTML adapter: a resolved interface (a system's examples/<name>.resolved.json) drawn as one HTML page with CSS.
// Tooling, not part of any definition: plain Node 22.18 or later, no dependencies.
//
//   node tools/adapters/html.mjs <system>/examples/<name>.resolved.json [--out <file.html>]
//
// It translates and adds nothing: every box, text, icon and slot is a part of the resolved tree, in the order its
// component's or pattern's anatomy gives, with the properties the resolver wrote, in the same CSS the preview draws a
// component's look with. A property written as a token is drawn as that token's custom property, declared from the
// system's tokens in the interface's context, so the page matches the resolved value; any other is drawn as its
// resolved value. What it cannot draw yet, and draws as nothing, is listed in the page's head as a comment and
// returned as `skipped`: lines (they need data) and the parts a runtime state, a condition or a per-row value changes,
// since a still page shows the interface at rest. tools/design-review draws screen candidates with it.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOM_CSS, S, boxCss, esc, glyph, resolveSystem, textCss } from "../preview.mjs";

/** A part's resolved properties in the form a look has: a token as {token}, anything else as its value. */
const lookOf = (props = {}) => Object.fromEntries(Object.entries(props).filter(([k]) => k !== "text").map(([k, p]) => [k, p.token ? `{${p.token}}` : p.current ? "current" : p.value]));

/**
 * What a text part says: the caller's words, else the content its look or its anatomy gives (a message by id, from
 * the definition's catalog), with each {placeholder} filled from the node's inputs, or left as its name.
 */
function wordsOf(node, part, def) {
  const given = node.parts?.[part.part]?.text;
  if (given !== undefined) return given;
  const content = node.parts?.[part.part]?.content?.value ?? part.content;
  if (typeof content !== "string") return "";
  const template = content.startsWith("message:") ? (def.messages?.[content.slice(8)] ?? content.slice(8)) : content;
  return template.replace(/\{([a-z][a-z0-9-]*)\}/g, (_, k) => (node.inputs?.[k] === undefined ? k : String(node.inputs[k])));
}

/**
 * The page for a resolved interface. `systemDir` is the system's folder: its component and pattern files give each
 * node's anatomy, and its tokens the custom properties for the interface's context. Returns { html, skipped }.
 */
export function resolvedToHtml(spec, systemDir) {
  const files = new Map();
  const definition = (file) => {
    if (!files.has(file)) files.set(file, JSON.parse(readFileSync(join(systemDir, file), "utf8")));
    return files.get(file);
  };
  const skipped = new Set();

  // `held` is the holder's look for the part this node fills: a glyph there names the held component's icon.
  function drawNode(node, held = {}) {
    if (node.text !== undefined && !node.component && !node.pattern) return esc(node.text);
    const { anatomy } = definition(node.file);
    const name = node.component ?? node.pattern;
    const present = (p) => p.part in (node.parts ?? {}) || node.holds?.[p.part] || node.fill?.[p.part];
    if (node.states || node.conditions || node.per) skipped.add(`${name}: states, conditions and per-row values (drawn at rest)`);
    const ground = node.ground?.token ? `{${node.ground.token}}` : node.ground?.value;
    // A look that reads an input, as a grid's column count does, takes the node's value or the definition's default.
    const inputs = { ...Object.fromEntries(Object.entries(definition(node.file).inputs ?? {}).filter(([, i]) => i.default !== undefined).map(([k, i]) => [k, i.default])), ...(node.inputs ?? {}) };
    const draw = (p) => {
      const look = lookOf(node.parts?.[p.part]);
      if (p.type === "box") {
        const inside = anatomy.filter((x) => x.in === p.part && present(x)).map(draw).join("");
        return `<span data-part="${esc(name)}.${esc(p.part)}"${p.surface ? ` data-surface="${p.surface}"` : ""} style="${esc(boxCss(look, ground, inputs, undefined, p.in ? lookOf(node.parts?.[p.in]) : undefined))}">${inside}</span>`;
      }
      if (p.type === "text") {
        if (look.visible === false) return "";
        const words = wordsOf(node, p, definition(node.file));
        return `<span style="${esc(textCss(look))}">${esc(words)}</span>`;
      }
      if (p.type === "slot") {
        const items = node.fill?.[p.part] ?? [];
        return items.map((item) => (item.component || item.pattern ? drawNode(item) : `<span style="${esc(textCss(look))}">${esc(item.text ?? "")}</span>`)).join("");
      }
      if (p.type === "component") return node.holds?.[p.part] ? drawNode(node.holds[p.part], look) : "";
      if (p.type === "icon") return look.visible === false ? "" : glyph(held.glyph ? { ...look, glyph: held.glyph } : look);
      skipped.add(`${name}.${p.part}: ${p.type} parts are not drawn`);
      return "";
    };
    return draw(anatomy.find((p) => !p.in));
  }

  // The system's data first: it carries the icon catalog the glyphs are drawn from.
  const data = resolveSystem(systemDir);
  const body = drawNode(spec.root);
  const set = data.combinations.find((c) => Object.entries(spec.context).every(([k, v]) => c.combo[k] === v));
  const vars = set ? Object.entries(set.tokens).map(([n, tk]) => `--${n}:${S.css(tk.type, tk.value)}`).join(";") : "";
  const notes = [...skipped].sort();
  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(spec.name)}</title>
${notes.length ? `<!-- Not drawn:\n${notes.map((n) => `  ${esc(n)}`).join("\n")}\n-->` : ""}
<style>:root{${vars}}body{margin:0;background:var(--color-bg);color:var(--color-text);font-family:var(--font-sans);font-size:var(--size-type-body)}body>span{min-block-size:100vh}${ROOM_CSS}</style>
</head>
<body>${body}</body>
</html>
`;
  return { html, skipped: notes };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file] = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && all[i - 1] !== "--out");
  if (!file) {
    console.error("usage: html.mjs <system>/examples/<name>.resolved.json [--out <file.html>]");
    process.exit(2);
  }
  const spec = JSON.parse(readFileSync(file, "utf8"));
  const { html, skipped } = resolvedToHtml(spec, resolve(dirname(file), ".."));
  const out = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;
  if (out) writeFileSync(out, html);
  else process.stdout.write(html);
  for (const s of skipped) console.error(`not drawn: ${s}`);
}
