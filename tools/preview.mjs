// Builds a page that shows a design system: its tokens drawn, its contrast pairs, and its specification.
// Tooling, not part of any definition: plain Node 20 or later, no dependencies.
//
//   node tools/preview.mjs                  every system in systems/
//   node tools/preview.mjs systems/self     one system
//
// It writes preview/<system>/index.html: one file, no script, nothing fetched. The file is built, so it is not committed.
//
// The page shows what the system's own check resolved (`node <system>/tools/check.mjs --json`), so it can never
// disagree with the tokens or with what was checked. How a token is drawn follows its $type, with three conventions:
//   - a dimension with a companion number `<name>-lh` is a type size, drawn as text at that size and line height;
//   - a dimension with "radius" in its name is drawn as a corner; any other dimension as a length;
//   - a number with "opacity" in its name is drawn as an opacity.
// The page's own colors and fonts are the system's (`bg`, `surface`, `border`, `text`, `text-muted`, `font-sans`,
// `font-mono`) where it has tokens by those names, and the browser's own colors and fonts where it does not.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/* ---------------------------------------------------------------- the page's own text */
// One catalog, addressed by identifier, with named placeholders and plural categories. A second language is a second
// catalog and a different LOCALE; nothing below builds a sentence from fragments.
const LOCALE = "en";
const DIRECTION = "ltr";
const MESSAGES = {
  "page.title": "{name} {version}: tokens and specification",
  "page.heading": "{name}",
  "page.built": "Built from the tokens by tools/preview.mjs. This page is a view of the definition, not an implementation of it.",
  "modifier.contexts": "{modifier}: {contexts}",
  "nav.label": "Sections",
  "check.passed": "All checks passed",
  "check.failed.one": "{count} check problem",
  "check.failed.other": "{count} check problems",
  "check.warning": "Warning: {text}",
  "check.problem": "Problem: {text}",
  "section.color": "Color",
  "section.contrast": "Contrast",
  "section.fontFamily": "Fonts",
  "section.type": "Type sizes",
  "section.dimension": "Sizes and shape",
  "section.number": "Numbers",
  "section.shadow": "Depth",
  "section.motion": "Motion",
  "section.spec": "Specification",
  "contrast.intro": "Every pair the check measures, drawn in its two colors. A pair below its minimum fails the check.",
  "contrast.ratio": "{ratio}:1",
  "contrast.minimum": "minimum {ratio}:1",
  "contrast.low": "below minimum",
  "motion.intro": "Point at a card, or focus it, to play its duration.",
  "varies.with": "changes with {modifier}",
  "value.px": "{value} ({px}px)",
  "value.lineHeight": "{size}, line height {lh}",
  "sample.line": "Sphinx of black quartz 0123456789",
  "sample.paragraph": "Sphinx of black quartz, judge my vow. A second sentence makes the line wrap, so the line height shows.",
  "sample.contrast": "Aa 123",
  "sample.opacity": "Aa 123",
  "spec.contents": "Contents",
};
const plural = new Intl.PluralRules(LOCALE);
const number = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 });
const listFormat = new Intl.ListFormat(LOCALE, { style: "narrow", type: "unit" });
const ratioFormat = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** A message, escaped, with its placeholders filled. `count` picks the plural form. */
const t = (id, params = {}) => {
  const message = MESSAGES[params.count === undefined ? id : `${id}.${plural.select(params.count)}`] ?? MESSAGES[`${id}.other`];
  if (message === undefined) throw new Error(`no message ${id}`);
  return esc(message.replace(/\{(\w+)\}/g, (_, key) => (key === "count" ? number.format(params.count) : params[key])));
};

/* ---------------------------------------------------------------- tokens as CSS */
const GENERIC_FAMILIES = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji"]);
const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const isAlias = (v) => typeof v === "string" && /^\{[^{}]+\}$/.test(v);
/** The CSS form of a resolved value. `tokens` are the same combination's, for a shadow's color alias. */
function css(type, v, tokens) {
  if (isAlias(v)) {
    const target = tokens[v.slice(1, -1)];
    return target ? css(target.type, target.value, tokens) : "initial";
  }
  switch (type) {
    case "color":
      return v.alpha === undefined ? "#" + v.components.map(hex2).join("") : `rgb(${v.components.map((c) => Math.round(c * 255)).join(" ")} / ${v.alpha})`;
    case "dimension":
    case "duration":
      return `${v.value}${v.unit}`;
    case "cubicBezier":
      return `cubic-bezier(${v.join(", ")})`;
    case "fontFamily":
      return [v].flat().map((f) => (GENERIC_FAMILIES.has(f) ? f : `"${f}"`)).join(", ");
    case "shadow":
      return `${css("dimension", v.offsetX)} ${css("dimension", v.offsetY)} ${css("dimension", v.blur)} ${css("dimension", v.spread)} ${css("color", v.color, tokens)}`;
    default:
      return String(v);
  }
}
/** The value as a reader wants it: a rem length also in pixels. */
const shown = (tk, tokens) => (tk.type === "dimension" && tk.value.unit === "rem" ? t("value.px", { value: css(tk.type, tk.value, tokens), px: number.format(tk.value.value * 16) }) : esc(css(tk.type, tk.value, tokens)));
const className = (s) => String(s).replace(/[^\w-]/g, "_");

/* ---------------------------------------------------------------- markdown */
// The subset the specifications use: headings, paragraphs, nested lists, tables, code, bold, emphasis and links.
function markdown(source, { tokenNames, linkBase }) {
  const contents = [];
  const slug = (s) => "spec-" + s.toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  const href = (h) => (/^(https?:|#|mailto:)/.test(h) ? h : linkBase + h);
  const prose = (s) =>
    esc(s)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text, h) => `<a href="${href(h)}">${text}</a>`)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<em>$2</em>");
  const code = (s) => (tokenNames.has(s) ? `<a class="tokref" href="#t-${s}"><code>${esc(s)}</code></a>` : `<code>${esc(s)}</code>`);
  const inline = (s) => s.split("`").map((part, i) => (i % 2 ? code(part) : prose(part))).join("");
  /** Cells of a table row; a pipe inside a code span does not split. */
  const cells = (line) => {
    const out = [""];
    let inCode = false;
    for (const ch of line.trim().replace(/^\||\|$/g, "")) {
      if (ch === "`") inCode = !inCode;
      if (ch === "|" && !inCode) out.push("");
      else out[out.length - 1] += ch;
    }
    return out.map((c) => c.trim());
  };
  const LIST = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
  const list = (items, at, indent) => {
    const tag = items[at].ordered ? "ol" : "ul";
    let html = `<${tag}>`;
    while (at < items.length && items[at].indent >= indent) {
      html += `<li>${inline(items[at].text)}`;
      at++;
      if (at < items.length && items[at].indent > indent) [html, at] = ((r) => [html + r[0], r[1]])(list(items, at, items[at].indent));
      html += "</li>";
    }
    return [html + `</${tag}>`, at];
  };
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  for (let i = 0; i < lines.length; ) {
    const line = lines[i];
    const heading = line.match(/^(#{1,5})\s+(.*)$/);
    if (!line.trim()) i++;
    else if (heading) {
      const level = heading[1].length + 1; // the page's own title is the only h1
      const id = slug(heading[2]);
      if (level === 3) contents.push({ id, text: heading[2] });
      out.push(`<h${level} id="${id}">${inline(heading[2])}</h${level}>`);
      i++;
    } else if (line.startsWith("|")) {
      const rows = [];
      for (; i < lines.length && lines[i].startsWith("|"); i++) rows.push(cells(lines[i]));
      const [head, , ...body] = rows;
      out.push(`<div class="scroll"><table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (LIST.test(line)) {
      const items = [];
      for (; i < lines.length && LIST.test(lines[i]); i++) {
        const [, space, mark, text] = lines[i].match(LIST);
        items.push({ indent: space.length, ordered: /\d/.test(mark), text });
      }
      for (let at = 0; at < items.length; ) {
        const [html, next] = list(items, at, items[at].indent);
        out.push(html);
        at = next;
      }
    } else {
      const para = [];
      for (; i < lines.length && lines[i].trim() && !/^#{1,5}\s/.test(lines[i]) && !lines[i].startsWith("|") && !LIST.test(lines[i]); i++) para.push(lines[i].trim());
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
  }
  return { html: out.join("\n"), contents: contents.map((c) => ({ id: c.id, html: inline(c.text) })) };
}

/* ---------------------------------------------------------------- one system's page */
function build(dir) {
  const system = basename(dir);
  const check = join(dir, "tools", "check.mjs");
  if (!existsSync(check)) throw new Error(`${dir} has no tools/check.mjs`);
  const run = spawnSync(process.execPath, [check, "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  let data;
  try {
    data = JSON.parse(run.stdout);
  } catch {
    throw new Error(`${check} --json did not print JSON:\n${run.stdout}${run.stderr}`);
  }

  const modifiers = data.modifiers;
  const names = Object.keys(modifiers);
  const key = (combo) => names.map((m) => className(combo[m])).join("-");
  const byKey = Object.fromEntries(data.combinations.map((c) => [key(c.combo), c.tokens]));
  const defaults = Object.fromEntries(names.map((m) => [m, modifiers[m].default]));
  const withContext = (modifier, context) => ({ ...defaults, [modifier]: context });
  const base = byKey[key(defaults)];
  const tokenNames = Object.keys(base);
  const valueIn = (name, combo) => css(byKey[key(combo)][name].type, byKey[key(combo)][name].value, byKey[key(combo)]);
  /** The first modifier whose contexts give this token different values, or undefined. */
  const variesWith = (name) => names.find((m) => new Set(modifiers[m].contexts.map((c) => valueIn(name, withContext(m, c)))).size > 1);
  const variables = (combo) => Object.entries(byKey[key(combo)]).map(([n, tk]) => `--${n}:${css(tk.type, tk.value, byKey[key(combo)])}`).join(";");
  const scheme = (combo) => Object.values(combo).find((c) => c === "light" || c === "dark");
  const lineHeightOf = (name) => (base[`${name}-lh`]?.type === "number" ? `${name}-lh` : null);
  const easing = tokenNames.find((n) => base[n].type === "cubicBezier");

  /* -------- what a token looks like */
  function specimen(name, tokens) {
    const tk = tokens[name];
    const value = css(tk.type, tk.value, tokens);
    const lh = lineHeightOf(name);
    if (tk.type === "color") return `<span class="swatch"><span style="background:${value}"></span></span>`;
    if (tk.type === "fontFamily") return `<span class="sample" style="font-family:${esc(value)}">${t("sample.line")}</span>`;
    if (tk.type === "fontWeight") return `<span class="sample" style="font-weight:${value}">${t("sample.line")}</span>`;
    if (tk.type === "dimension" && lh) return `<p class="sample" style="font-size:${value};line-height:${tokens[lh].value}">${t("sample.paragraph")}</p>`;
    if (tk.type === "dimension" && /radius/.test(name)) return `<span class="corner" style="border-radius:${value}"></span>`;
    if (tk.type === "dimension") return `<span class="length" style="inline-size:${value}"></span>`;
    if (tk.type === "number" && /opacity/.test(name)) return `<span class="opacity"><span style="opacity:${value}">${t("sample.opacity")}</span></span>`;
    if (tk.type === "shadow") return `<span class="lift" style="box-shadow:${value}"></span>`;
    if (tk.type === "duration") return `<span class="track"><span class="dot" style="transition-duration:${value}${easing ? `;transition-timing-function:var(--${easing})` : ""}"></span></span>`;
    if (tk.type === "cubicBezier") {
      const [x1, y1, x2, y2] = tk.value.map((n) => n * 100);
      return `<svg class="curve" viewBox="-4 -4 108 108" role="img" aria-label="${esc(value)}"><path class="curve__axis" d="M0 0V100H100"/><path class="curve__line" d="M0 100C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0"/></svg>`;
    }
    return "";
  }
  function caption(name, tokens) {
    const tk = tokens[name];
    const lh = lineHeightOf(name);
    return lh ? t("value.lineHeight", { size: shown(tk, tokens).replace(/&[a-z]+;/g, (e) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"' })[e]), lh: number.format(tokens[lh].value) }) : shown(tk, tokens);
  }
  function card(name) {
    const modifier = variesWith(name);
    const combos = modifier ? modifiers[modifier].contexts.map((c) => [c, withContext(modifier, c)]) : [[null, defaults]];
    const figures = combos
      .map(([context, combo]) => {
        const tokens = byKey[key(combo)];
        const label = context ? `<span class="context">${esc(context)}</span>` : "";
        return `<figure class="${context ? `scope c-${key(combo)}` : "plain"}">${specimen(name, tokens)}<figcaption>${label}<span class="mono">${caption(name, tokens)}</span></figcaption></figure>`;
      })
      .join("");
    const tag = modifier ? `<span class="tag">${t("varies.with", { modifier })}</span>` : "";
    return `<article class="token" id="t-${esc(name)}" tabindex="0"><header><h3 class="mono">${esc(name)}</h3>${tag}</header><p class="role">${esc(base[name].description ?? "")}</p><div class="figures">${figures}</div></article>`;
  }

  /* -------- sections */
  const isLineHeight = (n) => n.endsWith("-lh") && base[n.slice(0, -3)]?.type === "dimension";
  const groups = [
    ["color", (n) => base[n].type === "color"],
    ["fontFamily", (n) => base[n].type === "fontFamily" || base[n].type === "fontWeight"],
    ["type", (n) => base[n].type === "dimension" && lineHeightOf(n)],
    ["dimension", (n) => base[n].type === "dimension" && !lineHeightOf(n)],
    ["number", (n) => base[n].type === "number" && !isLineHeight(n)],
    ["shadow", (n) => base[n].type === "shadow"],
    ["motion", (n) => base[n].type === "duration" || base[n].type === "cubicBezier"],
  ]
    .map(([id, test]) => ({ id, names: tokenNames.filter(test) }))
    .filter((g) => g.names.length);
  const sections = groups.map((g) => `<section id="${g.id}" aria-labelledby="h-${g.id}"><h2 id="h-${g.id}">${t(`section.${g.id}`)}</h2>${g.id === "motion" ? `<p class="note">${t("motion.intro")}</p>` : ""}<div class="grid">${g.names.map(card).join("")}</div></section>`);

  const contrastModifier = names.find((m) => Object.keys(data.contrast ?? {}).every((c) => modifiers[m].contexts.includes(c)));
  const contrast = Object.entries(data.contrast ?? {});
  if (contrast.length) {
    const panels = contrast
      .map(([context, pairs]) => {
        const scope = contrastModifier ? `scope c-${key(withContext(contrastModifier, context))}` : "plain";
        const rows = pairs
          .map((p) => {
            const low = p.r < p.min;
            return `<li class="pair${low ? " pair--low" : ""}"><span class="pair__sample" style="color:${p.fg};background:${p.bg}">${t("sample.contrast")}</span><span class="pair__name">${esc(p.name)}</span><span class="mono">${t("contrast.ratio", { ratio: ratioFormat.format(p.r) })}</span><span class="pair__min">${low ? t("contrast.low") + ", " : ""}${t("contrast.minimum", { ratio: number.format(p.min) })}</span></li>`;
          })
          .join("");
        return `<div class="panel ${scope}"><h3 class="mono">${esc(context)}</h3><ul class="pairs">${rows}</ul></div>`;
      })
      .join("");
    sections.splice(groups[0]?.id === "color" ? 1 : 0, 0, `<section id="contrast" aria-labelledby="h-contrast"><h2 id="h-contrast">${t("section.contrast")}</h2><p class="note">${t("contrast.intro")}</p><div class="panels">${panels}</div></section>`);
    groups.splice(groups[0]?.id === "color" ? 1 : 0, 0, { id: "contrast" });
  }

  const specFile = join(dir, "STYLES.md");
  const out = join(repo, "preview", system);
  let spec = null;
  if (existsSync(specFile)) spec = markdown(readFileSync(specFile, "utf8"), { tokenNames: new Set(tokenNames), linkBase: relative(out, dir).split("\\").join("/") + "/" });

  /* -------- the check's verdict */
  const problems = data.results.flatMap((r) => r.fails.map((f) => t("check.problem", { text: `${r.name}: ${f}` })));
  const warnings = data.results.flatMap((r) => r.warns.map((w) => t("check.warning", { text: `${r.name}: ${w}` })));
  const verdict = `<p class="verdict${problems.length ? " verdict--bad" : ""}">${problems.length ? t("check.failed", { count: problems.length }) : t("check.passed")}</p>${[...problems, ...warnings].length ? `<ul class="findings">${[...problems, ...warnings].map((f) => `<li>${f}</li>`).join("")}</ul>` : ""}`;

  /* -------- styles */
  const darkModifier = names.find((m) => modifiers[m].contexts.includes("light") && modifiers[m].contexts.includes("dark"));
  const scopes = data.combinations.map((c) => `.c-${key(c.combo)}{${scheme(c.combo) ? `color-scheme:${scheme(c.combo)};` : ""}${variables(c.combo)}}`).join("\n");
  const style = `
:root{color-scheme:light dark;${variables(darkModifier ? withContext(darkModifier, "light") : defaults)}}
${darkModifier ? `@media (prefers-color-scheme:dark){:root{${variables(withContext(darkModifier, "dark"))}}}` : ""}
${scopes}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--bg,Canvas);color:var(--text,CanvasText);font-family:var(--font-sans,system-ui,sans-serif);font-size:var(--type-body,.875rem);line-height:1}
p,li,td,th,figcaption{line-height:var(--type-body-lh,1.45)}
h1,h2,h3,h4,h5,h6,p,ul,ol,figure{margin:0}
ul,ol{padding-inline-start:20px}
a{color:var(--accent,LinkText)}
:focus-visible{outline:2px solid var(--accent,Highlight);outline-offset:2px}
code,.mono{font-family:var(--font-mono,ui-monospace,monospace);font-size:var(--type-small,.8125rem);direction:ltr;unicode-bidi:isolate}
.muted,.role,.note,.pair__min,.context{color:var(--text-muted,GrayText)}
.band{background:var(--surface,Canvas);border-block-end:1px solid var(--border,GrayText);box-shadow:var(--shadow-edge,none);padding:12px 16px;display:grid;gap:8px}
.band h1{font-size:var(--type-title,1.125rem);font-weight:600;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}
.band nav ul,.modifiers{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.verdict{font-weight:600}
.verdict--bad{color:var(--danger,CanvasText)}
.findings{font-size:var(--type-small,.8125rem)}
main{max-inline-size:1180px;margin-inline:auto;padding:24px 16px 48px;display:grid;gap:32px}
section{display:grid;gap:12px;min-inline-size:0}
h2{font-size:var(--type-title,1.125rem);font-weight:600;padding-block-end:8px;border-block-end:1px solid var(--border,GrayText)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:12px}
.token{background:var(--surface,Canvas);border:1px solid var(--border,GrayText);border-radius:var(--radius-card,4px);padding:12px;display:grid;gap:8px;align-content:start;min-inline-size:0}
.token header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px}
.token h3{font-weight:600;overflow-wrap:anywhere}
.tag{font-size:var(--type-meta,.75rem);color:var(--text-muted,GrayText)}
.role{font-size:var(--type-small,.8125rem)}
.figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}
figure{display:grid;gap:6px;align-content:start;min-inline-size:0}
figure.scope{background:var(--bg,Canvas);color:var(--text,CanvasText);border:1px solid var(--border,GrayText);border-radius:var(--radius-ctl,4px);padding:8px}
figcaption{display:grid;gap:2px;font-size:var(--type-meta,.75rem);overflow-wrap:anywhere}
figcaption .mono{font-size:var(--type-meta,.75rem)}
.swatch{display:block;block-size:48px;border:1px solid var(--border,GrayText);border-radius:var(--radius-ctl,4px);overflow:hidden;background:repeating-conic-gradient(#fff 0 25%,#c4c4c4 0 50%) 0 0/12px 12px}
.swatch span{display:block;block-size:100%}
.sample{font-family:var(--font-sans,system-ui,sans-serif);overflow-wrap:anywhere}
span.sample{font-size:var(--type-prose,1rem);line-height:var(--type-body-lh,1.45)}
.corner{display:block;inline-size:72px;block-size:48px;background:var(--surface-2,ButtonFace);border:1px solid var(--border-strong,GrayText)}
.length{display:block;block-size:12px;max-inline-size:100%;background:var(--text,CanvasText);border-inline-start:1px solid var(--text,CanvasText)}
.opacity{display:block;padding:8px;background:var(--surface-2,ButtonFace);border-radius:var(--radius-ctl,4px)}
.lift{display:block;block-size:40px;margin-block:4px;background:var(--surface,Canvas);border:1px solid var(--border,GrayText);border-radius:var(--radius-ctl,4px)}
.track{display:block;padding:4px;background:var(--surface-2,ButtonFace);border-radius:var(--radius-ctl,4px)}
.dot{display:block;inline-size:12px;block-size:12px;border-radius:50%;background:var(--text,CanvasText);margin-inline-start:0;transition-property:margin-inline-start}
.token:hover .dot,.token:focus .dot,.token:focus-within .dot{margin-inline-start:calc(100% - 12px)}
.curve{inline-size:96px;block-size:96px;overflow:visible;fill:none}
.curve__axis{stroke:var(--border-strong,GrayText);stroke-width:1}
.curve__line{stroke:var(--text,CanvasText);stroke-width:2}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px}
.panel{background:var(--bg,Canvas);color:var(--text,CanvasText);border:1px solid var(--border,GrayText);border-radius:var(--radius-card,4px);padding:12px;display:grid;gap:8px;align-content:start;min-inline-size:0}
.panel h3{font-weight:600}
.pairs{list-style:none;padding:0;display:grid;gap:4px}
.pair{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:2px 8px;font-size:var(--type-small,.8125rem)}
.pair__sample{grid-row:span 2;inline-size:72px;padding:6px 8px;text-align:center;border:1px solid var(--border,GrayText);border-radius:var(--radius-ctl,4px);font-size:var(--type-small,.8125rem)}
.pair__name{overflow-wrap:anywhere}
.pair__min{grid-column:2 / -1;font-size:var(--type-meta,.75rem)}
.pair--low .pair__min{color:var(--danger,CanvasText);font-weight:600}
.spec{display:grid;gap:12px;max-inline-size:80ch}
.spec h2{margin-block-start:8px}
.spec h3{font-size:var(--type-prose,1rem);font-weight:600;margin-block-start:16px;padding-block-end:6px;border-block-end:1px solid var(--border,GrayText)}
.spec h4{font-size:var(--type-body,.875rem);font-weight:600;margin-block-start:8px}
.spec li + li,.spec li > ul,.spec li > ol{margin-block-start:4px}
.spec .contents{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.scroll{overflow-x:auto;max-inline-size:100%;border:1px solid var(--border,GrayText);border-radius:var(--radius-card,4px)}
table{border-collapse:collapse;inline-size:100%;background:var(--surface,Canvas);font-size:var(--type-small,.8125rem)}
th,td{padding:6px 8px;text-align:start;vertical-align:top;border-block-end:1px solid var(--border,GrayText)}
th{font-size:var(--type-meta,.75rem);font-weight:600;color:var(--text-muted,GrayText);background:var(--surface-2,ButtonFace)}
tbody tr:last-child td{border-block-end:0}
.tokref{text-decoration-style:dotted}
footer{max-inline-size:1180px;margin-inline:auto;padding:0 16px 32px;font-size:var(--type-small,.8125rem)}
@media (prefers-reduced-motion:reduce){.dot{transition-duration:1ms!important}}
`;

  /* -------- the document */
  const nav = [...groups.map((g) => ({ id: g.id, html: t(`section.${g.id}`) })), ...(spec ? [{ id: "spec", html: t("section.spec") }] : [])];
  const html = `<!doctype html>
<html lang="${LOCALE}" dir="${DIRECTION}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t("page.title", { name: data.name, version: data.version })}</title>
<style>${style}</style>
</head>
<body>
<header class="band">
<h1>${t("page.heading", { name: data.name })} <span class="mono">${esc(data.version)}</span></h1>
<ul class="modifiers muted">${names.map((m) => `<li class="mono">${t("modifier.contexts", { modifier: m, contexts: listFormat.format(modifiers[m].contexts) })}</li>`).join("")}</ul>
${verdict}
<nav aria-label="${t("nav.label")}"><ul>${nav.map((n) => `<li><a href="#${n.id}">${n.html}</a></li>`).join("")}</ul></nav>
</header>
<main>
${sections.join("\n")}
${spec ? `<section id="spec" class="spec" aria-labelledby="h-spec"><h2 id="h-spec">${t("section.spec")}</h2><nav aria-label="${t("spec.contents")}"><ul class="contents">${spec.contents.map((c) => `<li><a href="#${c.id}">${c.html}</a></li>`).join("")}</ul></nav>${spec.html}</section>` : ""}
</main>
<footer><p class="muted">${t("page.built")}</p></footer>
</body>
</html>
`;
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "index.html"), html);
  return { file: join(out, "index.html"), tokens: tokenNames.length, problems: problems.length };
}

/* ---------------------------------------------------------------- run */
const asked = process.argv.slice(2);
const systemsDir = join(repo, "systems");
const dirs = asked.length ? asked.map((a) => resolve(a)) : readdirSync(systemsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(systemsDir, d.name, "tokens.resolver.json"))).map((d) => join(systemsDir, d.name));
let failed = 0;
for (const dir of dirs) {
  try {
    const built = build(dir);
    console.log(`${relative(repo, built.file).split("\\").join("/")}  ${built.tokens} tokens${built.problems ? `, ${built.problems} check problem(s) shown on the page` : ""}`);
  } catch (e) {
    console.error(`FAIL ${dir}: ${e.message}`);
    failed++;
  }
}
process.exit(failed ? 1 : 0);
