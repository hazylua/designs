// Builds a page that shows a design system: its tokens drawn and in use, its contrast pairs, and its specification.
// Tooling, not part of any definition: plain Node 20 or later, no dependencies.
//
//   node tools/preview.mjs                  every system in systems/
//   node tools/preview.mjs systems/self     one system
//   node tools/preview.mjs --serve          the same pages from a local server, http://127.0.0.1:5310/ (--port to change),
//                                           where adjusted values can be saved into the token files
//
// Built, it writes preview/<system>/index.html: one file, nothing fetched, not committed.
//
// The page shows what the system's own check resolved (`node <system>/tools/check.mjs --json`), so it can never
// disagree with the tokens or with what was checked.
//
// How a token is drawn:
//   - By its $type, with three conventions: a dimension `size-<role>` with a companion number `line-height-<role>` is
//     a type size, drawn as text at that size and line height; a dimension with "radius" in its name is a corner, any
//     other a length; a number with "opacity" in its name is an opacity.
//   - In use, by its name: a system may keep `tools/examples.mjs`, rules that give the tokens matching a name pattern
//     a small example. A new token named to an existing pattern gets its example with no change anywhere.
//
// Without script the page is complete and still. With script every value can be adjusted where it is drawn: the
// examples, the contrast ratios and every token that follows the changed one update at once, and "Show changes"
// lists what changed as JSON, by file and token. Served, "Save to files" writes those values into the token files and
// the page is built again from them, with the check's verdict. Saving changes values only: a changed value is still a
// release, so the specification, where it states the value, the version and the changelog change with it.
//
// The page's own colors and fonts are the system's (`color-bg`, `color-surface`, `color-border`, `color-text`,
// `color-text-muted`, `font-sans`, `font-mono`) where it has tokens by those names, and the browser's own where it does not.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/* ---------------------------------------------------------------- the page's own text */
// One catalog, addressed by identifier, with named placeholders and plural categories. A second language is a second
// catalog and a different LOCALE. A system's examples add their own messages, under identifiers of their own.
const LOCALE = "en";
const DIRECTION = "ltr";
const MESSAGES = {
  "page.title": "{name} {version}: tokens and specification",
  "page.heading": "{name}",
  "page.built": "Built from the tokens by tools/preview.mjs. This page is a view of the definition, not an implementation of it; the examples are sketches.",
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
  "contrast.lowMinimum": "below the minimum of {ratio}:1",
  "motion.intro": "Point at a card, or focus it, to play its duration.",
  "varies.with": "changes with {modifier}",
  "value.px": "{value} ({px}px)",
  "value.lineHeight": "{size}, line height {lh}",
  "sample.line": "Sphinx of black quartz 0123456789",
  "sample.paragraph": "Sphinx of black quartz, judge my vow. A second sentence makes the line wrap, so the line height shows.",
  "sample.contrast": "Aa 123",
  "sample.opacity": "Aa 123",
  "spec.contents": "Contents",
  "adjust.bar": "Adjusted values",
  "adjust.none": "No value changed",
  "adjust.changed.one": "{count} value changed",
  "adjust.changed.other": "{count} values changed",
  "adjust.low.one": "{count} contrast pair below its minimum",
  "adjust.low.other": "{count} contrast pairs below their minimum",
  "adjust.show": "Show changes",
  "adjust.reset": "Reset",
  "adjust.group": "Adjust {token}",
  "adjust.groupIn": "Adjust {token} in {context}",
  "adjust.follows": "Follows {token}",
  "adjust.color": "Color",
  "adjust.hex": "Hex value",
  "adjust.alpha": "Opacity",
  "adjust.value": "Value",
  "adjust.family": "Font names, separated by commas",
  "adjust.lineHeight": "Line height",
  "adjust.offsetX": "Across",
  "adjust.offsetY": "Down",
  "adjust.blur": "Blur",
  "adjust.spread": "Spread",
  "adjust.dialog.title": "Changed values",
  "adjust.dialog.note": "Each change names its file and its token. This page writes nothing: put the values into those files, change the specification where it states them, and release a new version.",
  "adjust.dialog.noteServed": "Each change names its file and its token. Save writes them into those files; then change the specification where it states them, and release a new version.",
  "adjust.save": "Save to files",
  "adjust.saving": "Saving",
  "adjust.saved.one": "Saved {count} value to the token files. Change the specification where it states it, and release a new version.",
  "adjust.saved.other": "Saved {count} values to the token files. Change the specification where they are stated, and release a new version.",
  "adjust.notSaved": "Not saved: {reason}",
  "adjust.dialog.json": "The changes as JSON",
  "adjust.copy": "Copy",
  "adjust.copied": "Copied",
  "adjust.close": "Close",
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const className = (s) => String(s).replace(/[^\w-]/g, "_");

/* ---------------------------------------------------------------- shared with the page */
// This function runs here, to build the page, and is written into the page, to redraw it when a value is adjusted.
// So it uses nothing outside itself. `tokens` is one combination: { name: { type, value, alias, file } }, where
// `value` is resolved and `alias` names the token this one follows, when it follows one.
function shared() {
  const GENERIC_FAMILIES = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji"]);
  const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
  const isAlias = (v) => typeof v === "string" && v.startsWith("{") && v.endsWith("}");
  /** The token a name leads to once aliases are followed. */
  const concrete = (name, tokens, depth = 0) => {
    const tk = tokens[name];
    return tk && tk.alias && depth < 16 ? concrete(tk.alias, tokens, depth + 1) : tk;
  };
  /** A value in CSS. With `tokens`, an alias becomes the value it leads to; without, it becomes var(--name), so it follows. */
  function css(type, v, tokens) {
    if (isAlias(v)) {
      const name = v.slice(1, -1);
      if (!tokens) return `var(--${name})`;
      const tk = concrete(name, tokens);
      return tk ? css(tk.type, tk.value, tokens) : "initial";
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
  const declarations = (tokens) => Object.entries(tokens).map(([name, tk]) => `--${name}:${tk.alias ? `var(--${tk.alias})` : css(tk.type, tk.value)}`).join(";");
  /**
   * Every rule that sets the variables: one for `selector`, by the reader's light or dark setting, and one class per
   * combination. The page itself is `:root` and keeps the values it was built with; a place that shows a token outside
   * any combination is `.live`, and follows an adjustment.
   */
  const rules = (byKey, meta, selector) =>
    [
      `${selector}{${declarations(byKey[meta.root])}}`,
      meta.dark ? `@media (prefers-color-scheme:dark){${selector}{${declarations(byKey[meta.dark])}}}` : "",
      ...meta.scopes.map((s) => `.c-${s.key}{${s.scheme ? `color-scheme:${s.scheme};` : ""}${declarations(byKey[s.key])}}`),
    ].join("\n");
  /** A token's value in CSS with nothing left to follow. */
  const plain = (name, tokens) => {
    const tk = concrete(name, tokens);
    return tk ? css(tk.type, tk.value, tokens) : "";
  };
  /** A token's value as a reader wants it: a rem length also in pixels, a type size with its line height. */
  function shown(name, tokens, message, number) {
    const tk = concrete(name, tokens);
    const value = tk.type === "dimension" && tk.value.unit === "rem" ? message("value.px", { value: plain(name, tokens), px: number(tk.value.value * 16) }) : plain(name, tokens);
    const lh = name.startsWith("size-") ? concrete(`line-height-${name.slice(5)}`, tokens) : null;
    return lh && lh.type === "number" ? message("value.lineHeight", { size: value, lh: number(lh.value) }) : value;
  }
  /** The path of an easing curve in a 100 by 100 box. */
  const curve = (v) => `M0 100C${v[0] * 100} ${100 - v[1] * 100} ${v[2] * 100} ${100 - v[3] * 100} 100 0`;

  // Contrast, as the check measures it.
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const luminance = (h) => {
    const [r, g, b] = rgb(h).map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const tint = (color, base, p = 0.12) => "#" + rgb(color).map((c, i) => Math.round(c * p + rgb(base)[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
  const hexOf = (name, tokens) => {
    const tk = concrete(name, tokens);
    return tk && tk.type === "color" && tk.value.alpha === undefined ? "#" + tk.value.components.map(hex2).join("") : null;
  };
  /** A side of a pair is a token's name, or the 12% tint of one token over another. */
  const sideHex = (side, tokens) => {
    if (typeof side === "string") return hexOf(side, tokens);
    const [color, base] = side.tint.map((n) => hexOf(n, tokens));
    return color && base ? tint(color, base) : null;
  };
  const sideCss = (side) => (typeof side === "string" ? `var(--${side})` : `color-mix(in srgb,var(--${side.tint[0]}) 12%,var(--${side.tint[1]}))`);
  const pairRatio = (pair, tokens) => {
    const [fg, bg] = [sideHex(pair.of.fg, tokens), sideHex(pair.of.bg, tokens)];
    return fg && bg ? ratio(fg, bg) : null;
  };

  /** Messages with their placeholders filled, and numbers in the locale. `count` picks the plural form. */
  function messenger(messages, locale) {
    const plural = new Intl.PluralRules(locale);
    const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 4 });
    const ratioFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const message = (id, params = {}) => {
      const text = messages[params.count === undefined ? id : `${id}.${plural.select(params.count)}`] ?? messages[`${id}.other`] ?? messages[id];
      if (text === undefined) throw new Error(`no message ${id}`);
      return text.replace(/\{(\w+)\}/g, (_, key) => (key === "count" ? numberFormat.format(params.count) : params[key]));
    };
    return { message, number: (n) => numberFormat.format(n), ratio: (n) => ratioFormat.format(n) };
  }
  return { hex2, concrete, css, rules, plain, shown, curve, sideCss, pairRatio, messenger };
}
const S = shared();

/* ---------------------------------------------------------------- the page's script */
// Written into the page as it is. It wires the controls the page already holds, so nothing appears or moves when it
// loads; without script the controls are hidden and the page is the same page.
function client(S, DATA) {
  const { message, number, ratio } = S.messenger(DATA.messages, DATA.locale);
  const original = DATA.byKey;
  let state = structuredClone(original);
  const keys = Object.keys(original);
  const live = document.head.appendChild(document.createElement("style"));
  const $ = (id) => document.getElementById(id);
  /** The combinations an edit reaches: every one, or those in this modifier's context. */
  const reach = (box) => keys.filter((k) => !box.dataset.mod || DATA.combos[k][box.dataset.mod] === box.dataset.ctx);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  function changes() {
    const out = new Map();
    for (const k of keys) for (const [name, tk] of Object.entries(state[k])) if (!same(tk.value, original[k][name].value)) out.set(`${tk.file}#${name}`, { file: tk.file, token: name, $value: tk.value });
    return [...out.values()];
  }

  function render() {
    live.textContent = S.rules(state, DATA.meta, ".live"); // never :root, so the page stays readable whatever is tried
    for (const el of document.querySelectorAll("[data-caption]")) el.textContent = S.shown(el.dataset.caption, state[el.dataset.key], message, number);
    for (const el of document.querySelectorAll("[data-curve]")) el.setAttribute("d", S.curve(S.concrete(el.dataset.curve, state[el.dataset.key]).value));
    let low = 0;
    for (const el of document.querySelectorAll("[data-pair]")) {
      const pair = DATA.contrast[el.dataset.context][Number(el.dataset.pair)];
      if (!pair.of) continue;
      const r = S.pairRatio(pair, state[el.dataset.key]);
      const isLow = r === null || r < pair.min;
      if (isLow) low++;
      el.classList.toggle("pair--low", isLow);
      el.querySelector(".pair__ratio").textContent = r === null ? "" : message("contrast.ratio", { ratio: ratio(r) });
      el.querySelector(".pair__min").textContent = message(isLow ? "contrast.lowMinimum" : "contrast.minimum", { ratio: number(pair.min) });
    }
    const list = changes();
    const changed = new Set(list.map((c) => c.token));
    for (const card of document.querySelectorAll(".token")) card.classList.toggle("token--changed", [...card.querySelectorAll(".adjust")].some((box) => changed.has(box.dataset.token)));
    $("adjust-changed").textContent = list.length ? message("adjust.changed", { count: list.length }) : message("adjust.none");
    $("adjust-low").textContent = low ? message("adjust.low", { count: low }) : "";
    $("adjust-show").disabled = $("adjust-reset").disabled = !list.length;
    if ($("adjust-save")) $("adjust-save").disabled = !list.length;
  }

  /** One input changed: read it into the token's value, in every combination the control reaches. */
  function apply(box, input) {
    const name = box.dataset.token;
    const reached = reach(box);
    let v = structuredClone(state[reached[0]][name].value);
    const part = input.dataset.part;
    const n = input.value.trim() === "" ? NaN : Number(input.value);
    if (part === "picker" || part === "hex") {
      const hex = input.value.trim().toLowerCase();
      if (!/^#[0-9a-f]{6}$/.test(hex)) return;
      v.components = [1, 3, 5].map((i) => Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 10000) / 10000);
      v.hex = hex;
      for (const other of box.querySelectorAll('[data-part="picker"],[data-part="hex"]')) if (other !== input) other.value = hex;
    } else if (part === "family") {
      const names = input.value.split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
      if (!names.length) return;
      v = names;
    } else if (!Number.isFinite(n)) return;
    else if (part === "alpha") v.alpha = n;
    else if (part === "value") v = typeof v === "object" ? { ...v, value: n } : n;
    else if (/^[0-3]$/.test(part)) v[Number(part)] = n;
    else v[part] = { ...v[part], value: n }; // a shadow's offsetX, offsetY, blur or spread
    for (const k of reached) state[k][name] = { ...state[k][name], value: v };
    render();
  }

  /** Put a control's inputs back to the token's value. */
  function fill(box) {
    const v = state[reach(box)[0]][box.dataset.token].value;
    for (const input of box.querySelectorAll("[data-part]")) {
      const part = input.dataset.part;
      if (part === "picker" || part === "hex") input.value = "#" + v.components.map(S.hex2).join("");
      else if (part === "family") input.value = [v].flat().join(", ");
      else if (part === "alpha") input.value = v.alpha;
      else if (part === "value") input.value = typeof v === "object" ? v.value : v;
      else if (/^[0-3]$/.test(part)) input.value = v[Number(part)];
      else input.value = v[part].value;
    }
  }

  document.addEventListener("input", (e) => {
    const box = e.target.closest?.(".adjust");
    if (box && e.target.dataset.part) apply(box, e.target);
  });
  $("adjust-reset").addEventListener("click", () => {
    state = structuredClone(original);
    for (const box of document.querySelectorAll(".adjust")) fill(box);
    render();
  });
  $("adjust-show").addEventListener("click", () => {
    $("adjust-json").value = JSON.stringify({ system: DATA.name, version: DATA.version, changes: changes() }, null, 2);
    $("adjust-copied").textContent = "";
    $("adjust-dialog").showModal();
  });
  $("adjust-copy").addEventListener("click", async () => {
    const area = $("adjust-json");
    try {
      await navigator.clipboard.writeText(area.value);
    } catch {
      area.select();
      document.execCommand("copy");
    }
    $("adjust-copied").textContent = message("adjust.copied");
  });

  // Served by `node tools/preview.mjs --serve`: Save writes the changes into the token files, then the page is built again.
  const save = $("adjust-save");
  if (save) {
    const saved = Number(new URLSearchParams(location.search).get("saved"));
    if (saved > 0) $("adjust-result").textContent = message("adjust.saved", { count: saved });
    save.addEventListener("click", async () => {
      const list = changes();
      save.disabled = true;
      $("adjust-result").textContent = message("adjust.saving");
      try {
        const response = await fetch("save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ version: DATA.version, changes: list }) });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error || response.statusText);
        location.replace(`${location.pathname}?saved=${body.saved}${location.hash}`);
      } catch (e) {
        $("adjust-result").textContent = message("adjust.notSaved", { reason: e.message });
        save.disabled = !changes().length;
      }
    });
  }
  render();
}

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
      if (at < items.length && items[at].indent > indent) {
        const [nested, next] = list(items, at, items[at].indent);
        html += nested;
        at = next;
      }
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
/** What the system's check resolved: tokens, contrast pairs and results. */
function resolveSystem(dir) {
  const check = join(dir, "tools", "check.mjs");
  if (!existsSync(check)) throw new Error(`${dir} has no tools/check.mjs`);
  const run = spawnSync(process.execPath, [check, "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  try {
    return JSON.parse(run.stdout);
  } catch {
    throw new Error(`${check} --json did not print JSON:\n${run.stdout}${run.stderr}`);
  }
}

/** The page, as HTML. With `served`, it has a Save action that posts to `save` beside it. */
async function render(dir, { served = false } = {}) {
  const system = basename(dir);
  const data = resolveSystem(dir);

  // The system's examples by name pattern, if it keeps any. The query makes a server read the file again after it changes.
  const examplesFile = join(dir, "tools", "examples.mjs");
  const examples = existsSync(examplesFile) ? await import(`${pathToFileURL(examplesFile).href}?v=${statSync(examplesFile).mtimeMs}`) : {};
  const globs = (match) => [match].flat().map((g) => new RegExp("^" + g.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$"));
  const ruleFor = (name) => (examples.rules ?? []).find((r) => globs(r.match).some((re) => re.test(name)));

  const messages = { ...(examples.messages ?? {}), ...MESSAGES };
  const { message, number, ratio } = S.messenger(messages, LOCALE);
  const listFormat = new Intl.ListFormat(LOCALE, { style: "narrow", type: "unit" });
  /** A message, escaped for HTML. */
  const t = (id, params) => esc(message(id, params));
  /** A message with HTML in place of some placeholders. */
  const rich = (id, html) => Object.entries(html).reduce((s, [k, h]) => s.replace(`@@${k}@@`, h), t(id, Object.fromEntries(Object.keys(html).map((k) => [k, `@@${k}@@`]))));

  const modifiers = data.modifiers;
  const names = Object.keys(modifiers);
  const key = (combo) => names.map((m) => className(combo[m])).join("-");
  const combos = Object.fromEntries(data.combinations.map((c) => [key(c.combo), c.combo]));
  const byKey = Object.fromEntries(data.combinations.map((c) => [key(c.combo), Object.fromEntries(Object.entries(c.tokens).map(([n, tk]) => [n, { type: tk.type, value: tk.value, alias: tk.alias, file: tk.file }]))]));
  const defaults = Object.fromEntries(names.map((m) => [m, modifiers[m].default]));
  const withContext = (modifier, context) => ({ ...defaults, [modifier]: context });
  const base = data.combinations.find((c) => key(c.combo) === key(defaults)).tokens;
  const tokenNames = Object.keys(base);
  /** The first modifier whose contexts give this token different values, or undefined. */
  const variesWith = (name) => names.find((m) => new Set(modifiers[m].contexts.map((c) => S.plain(name, byKey[key(withContext(m, c))]))).size > 1);
  const scheme = (combo) => Object.values(combo).find((c) => c === "light" || c === "dark");
  const lineHeightOf = (name) => (name.startsWith("size-") && base[`line-height-${name.slice(5)}`]?.type === "number" ? `line-height-${name.slice(5)}` : null);
  const easing = tokenNames.find((n) => base[n].type === "cubicBezier");
  const darkModifier = names.find((m) => modifiers[m].contexts.includes("light") && modifiers[m].contexts.includes("dark"));
  const meta = {
    root: key(darkModifier ? withContext(darkModifier, "light") : defaults),
    dark: darkModifier ? key(withContext(darkModifier, "dark")) : null,
    scopes: data.combinations.map((c) => ({ key: key(c.combo), scheme: scheme(c.combo) })),
  };

  /* -------- what a token looks like: every value is read through its variable, so it follows an adjustment */
  function specimen(name, k) {
    const tk = byKey[k][name];
    const v = `var(--${name})`;
    const lh = lineHeightOf(name);
    if (tk.type === "color") return `<span class="swatch"><span style="background:${v}"></span></span>`;
    if (tk.type === "fontFamily") return `<span class="sample" style="font-family:${v}">${t("sample.line")}</span>`;
    if (tk.type === "fontWeight") return `<span class="sample" style="font-weight:${v}">${t("sample.line")}</span>`;
    if (tk.type === "dimension" && lh) return `<p class="sample" style="font-size:${v};line-height:var(--${lh})">${t("sample.paragraph")}</p>`;
    if (tk.type === "dimension" && /radius/.test(name)) return `<span class="corner" style="border-radius:${v}"></span>`;
    if (tk.type === "dimension") return `<span class="length" style="inline-size:${v}"></span>`;
    if (tk.type === "number" && /opacity/.test(name)) return `<span class="opacity"><span style="opacity:${v}">${t("sample.opacity")}</span></span>`;
    if (tk.type === "shadow") return `<span class="lift" style="box-shadow:${v}"></span>`;
    if (tk.type === "duration") return `<span class="track"><span class="dot" style="transition-duration:${v}${easing ? `;transition-timing-function:var(--${easing})` : ""}"></span></span>`;
    if (tk.type === "cubicBezier") return `<svg class="curve" viewBox="-4 -4 108 108" aria-hidden="true"><path class="curve__axis" d="M0 0V100H100"/><path class="curve__line" data-curve="${esc(name)}" data-key="${k}" d="${S.curve(S.concrete(name, byKey[k]).value)}"/></svg>`;
    return "";
  }

  /* -------- the controls that adjust one token in one place. A token that follows another has none: adjust that one. */
  function controls(name, k, modifier, context, legend) {
    const tk = byKey[k][name];
    if (tk.alias) return "";
    const v = tk.value;
    const num = (part, value, { step, min, max, label, unit, visible } = {}) =>
      `<label class="num">${visible ? `<span>${visible}</span>` : ""}<input type="number" data-part="${part}" value="${value}" step="${step ?? "any"}"${min === undefined ? "" : ` min="${min}"`}${max === undefined ? "" : ` max="${max}"`} aria-label="${label}">${unit ? `<span class="unit mono">${esc(unit)}</span>` : ""}</label>`;
    let inputs = "";
    if (tk.type === "color") {
      const hex = "#" + v.components.map(S.hex2).join("");
      inputs = `<input type="color" data-part="picker" value="${hex}" aria-label="${t("adjust.color")}"><input type="text" data-part="hex" value="${hex}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${t("adjust.hex")}">`;
      if (v.alpha !== undefined) inputs += num("alpha", v.alpha, { step: 0.01, min: 0, max: 1, label: t("adjust.alpha"), visible: t("adjust.alpha") });
    } else if (tk.type === "dimension") inputs = num("value", v.value, { step: v.unit === "rem" ? 0.0625 : 1, min: 0, label: t("adjust.value"), unit: v.unit });
    else if (tk.type === "duration") inputs = num("value", v.value, { step: v.unit === "ms" ? 10 : 0.01, min: 0, label: t("adjust.value"), unit: v.unit });
    else if (tk.type === "number") inputs = num("value", v, { step: 0.05, min: 0, max: /opacity/.test(name) ? 1 : undefined, label: t("adjust.value") });
    else if (tk.type === "fontWeight") inputs = num("value", v, { step: 100, min: 1, max: 1000, label: t("adjust.value") });
    else if (tk.type === "cubicBezier") inputs = ["x1", "y1", "x2", "y2"].map((axis, i) => num(String(i), v[i], { step: 0.05, min: i % 2 ? undefined : 0, max: i % 2 ? undefined : 1, label: axis, visible: `<span class="mono">${axis}</span>` })).join("");
    else if (tk.type === "fontFamily") inputs = `<input type="text" data-part="family" value="${esc([v].flat().join(", "))}" spellcheck="false" autocomplete="off" aria-label="${t("adjust.family")}">`;
    else if (tk.type === "shadow") inputs = ["offsetX", "offsetY", "blur", "spread"].map((part) => num(part, v[part].value, { step: 1, min: part === "blur" ? 0 : undefined, label: t(`adjust.${part}`), visible: t(`adjust.${part}`), unit: v[part].unit })).join("");
    if (!inputs) return "";
    const label = modifier ? t("adjust.groupIn", { token: name, context }) : t("adjust.group", { token: name });
    return `<div class="adjust adjust--${tk.type}" role="group" aria-label="${label}" data-token="${esc(name)}"${modifier ? ` data-mod="${esc(modifier)}" data-ctx="${esc(context)}"` : ""}>${legend ? `<span class="adjust__legend">${legend}</span>` : ""}${inputs}</div>`;
  }

  function card(name) {
    const modifier = variesWith(name);
    const rule = ruleFor(name);
    const lh = lineHeightOf(name);
    const places = modifier ? modifiers[modifier].contexts.map((c) => [c, key(withContext(modifier, c))]) : [[null, key(defaults)]];
    const figures = places
      .map(([context, k]) => {
        const tokens = byKey[k];
        const label = context ? `<span class="context">${esc(context)}</span>` : "";
        const follows = tokens[name].alias ? `<span class="follows">${rich("adjust.follows", { token: `<a class="tokref" href="#t-${esc(tokens[name].alias)}"><code>${esc(tokens[name].alias)}</code></a>` })}</span>` : "";
        const example = rule ? `<div class="example">${rule.html({ name, t })}</div>` : "";
        const adjust = controls(name, k, modifier, context) + (lh ? controls(lh, k, modifier, context, t("adjust.lineHeight")) : "");
        // The controls sit outside the figure, in the page's own colors, so they stay usable whatever the value becomes.
        return `<div class="spot"><figure class="${context ? `scope c-${k}` : "live"}">${specimen(name, k)}${example}<figcaption>${label}<span class="mono" data-caption="${esc(name)}" data-key="${k}">${esc(S.shown(name, tokens, message, number))}</span>${follows}</figcaption></figure>${adjust}</div>`;
      })
      .join("");
    const tag = modifier ? `<span class="tag">${t("varies.with", { modifier })}</span>` : "";
    return `<article class="token" id="t-${esc(name)}" tabindex="0"><header><h3 class="mono">${esc(name)}</h3>${tag}</header><p class="role">${esc(base[name].description ?? "")}</p><div class="figures">${figures}</div></article>`;
  }

  /* -------- sections */
  const isLineHeight = (n) => n.startsWith("line-height-") && base[`size-${n.slice(12)}`]?.type === "dimension";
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

  const contrast = Object.entries(data.contrast ?? {});
  const contrastModifier = names.find((m) => contrast.every(([c]) => modifiers[m].contexts.includes(c)));
  if (contrast.length) {
    const panels = contrast
      .map(([context, pairs]) => {
        const k = key(contrastModifier ? withContext(contrastModifier, context) : defaults);
        const rows = pairs
          .map((p, i) => {
            const low = p.r < p.min;
            const colors = p.of ? `color:${S.sideCss(p.of.fg)};background:${S.sideCss(p.of.bg)}` : `color:${p.fg};background:${p.bg}`;
            return `<li class="pair${low ? " pair--low" : ""}" data-pair="${i}" data-context="${esc(context)}" data-key="${k}"><span class="pair__sample" style="${colors}">${t("sample.contrast")}</span><span class="pair__name">${esc(p.name)}</span><span class="mono pair__ratio">${t("contrast.ratio", { ratio: ratio(p.r) })}</span><span class="pair__min">${t(low ? "contrast.lowMinimum" : "contrast.minimum", { ratio: number(p.min) })}</span></li>`;
          })
          .join("");
        return `<div class="panel ${contrastModifier ? `scope c-${k}` : "live"}"><h3 class="mono">${esc(context)}</h3><ul class="pairs">${rows}</ul></div>`;
      })
      .join("");
    const at = groups[0]?.id === "color" ? 1 : 0;
    sections.splice(at, 0, `<section id="contrast" aria-labelledby="h-contrast"><h2 id="h-contrast">${t("section.contrast")}</h2><p class="note">${t("contrast.intro")}</p><div class="panels">${panels}</div></section>`);
    groups.splice(at, 0, { id: "contrast" });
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
  const style = `
${S.rules(byKey, meta, ":root,.live")}
:root{color-scheme:light dark}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;background:var(--color-bg,Canvas);color:var(--color-text,CanvasText);font-family:var(--font-sans,system-ui,sans-serif);font-size:var(--size-type-body,.875rem);line-height:1}
p,li,td,th,figcaption{line-height:var(--line-height-type-body,1.45)}
h1,h2,h3,h4,h5,h6,p,ul,ol,figure{margin:0}
ul,ol{padding-inline-start:20px}
a{color:var(--color-accent,LinkText)}
:focus-visible{outline:2px solid var(--color-accent,Highlight);outline-offset:2px}
[id]{scroll-margin-block-start:64px}
code,.mono{font-family:var(--font-mono,ui-monospace,monospace);font-size:var(--size-type-small,.8125rem);direction:ltr;unicode-bidi:isolate}
.muted,.role,.note,.pair__min,.context,.follows,.unit,.adjust__legend,.num > span{color:var(--color-text-muted,GrayText)}
.band{background:var(--color-surface,Canvas);border-block-end:1px solid var(--color-border,GrayText);padding:12px 16px;display:grid;gap:8px}
.band h1{font-size:var(--size-type-title,1.125rem);font-weight:600;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}
.band nav ul,.modifiers{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.verdict{font-weight:600}
.verdict--bad{color:var(--color-danger,CanvasText)}
.findings{font-size:var(--size-type-small,.8125rem)}
.adjustbar{position:sticky;inset-block-start:0;z-index:5;background:var(--color-surface,Canvas);border-block-end:1px solid var(--color-border,GrayText);box-shadow:var(--shadow-edge,none);padding:8px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;min-block-size:45px}
.adjustbar output{line-height:1}
#adjust-changed{font-weight:600}
#adjust-low{color:var(--color-danger,CanvasText);font-weight:600}
.adjustbar__actions{display:flex;gap:8px;margin-inline-start:auto}
button,.adjust input{font:inherit;font-size:var(--size-type-small,.8125rem);block-size:var(--size-control-h,28px);border:1px solid var(--color-border-strong,GrayText);border-radius:var(--size-radius-ctl,4px);background:var(--color-surface,Field);color:var(--color-text,FieldText);padding-inline:8px;min-inline-size:0;line-height:1}
button{cursor:pointer;font-weight:600}
button.primary{background:var(--color-accent,ButtonText);color:var(--color-accent-contrast,ButtonFace);border-color:transparent}
#adjust-result{color:var(--color-text-muted,GrayText);font-size:var(--size-type-small,.8125rem)}
button:disabled{opacity:var(--opacity-disabled,.55);cursor:default}
main{max-inline-size:1240px;margin-inline:auto;padding:24px 16px 48px;display:grid;gap:32px}
section{display:grid;gap:12px;min-inline-size:0}
h2{font-size:var(--size-type-title,1.125rem);font-weight:600;padding-block-end:8px;border-block-end:1px solid var(--color-border,GrayText)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:12px}
.token{background:var(--color-surface,Canvas);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px);padding:12px;display:grid;gap:8px;align-content:start;min-inline-size:0}
.token--changed{border-color:var(--color-accent,Highlight)}
.token header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px}
.token h3{font-weight:600;overflow-wrap:anywhere}
.tag{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText)}
.role{font-size:var(--size-type-small,.8125rem)}
.figures{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:8px}
.spot{display:grid;gap:8px;align-content:start;min-inline-size:0}
figure{display:grid;gap:8px;align-content:start;min-inline-size:0}
figure.live{color:var(--color-text,CanvasText)}
figure.scope{background:var(--color-bg,Canvas);color:var(--color-text,CanvasText);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px);padding:8px}
.example{min-inline-size:0}
figcaption{display:grid;gap:2px;font-size:var(--size-type-meta,.75rem);overflow-wrap:anywhere}
figcaption .mono,figcaption code{font-size:var(--size-type-meta,.75rem)}
.adjust{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-inline-size:0}
.adjust__legend{inline-size:100%;font-size:var(--size-type-meta,.75rem);line-height:1}
.adjust input{font-family:var(--font-mono,ui-monospace,monospace);padding-inline:6px}
.adjust input[type=number]{inline-size:68px}
.adjust input[type=color]{inline-size:var(--size-control-h,28px);padding:2px;flex:none}
.adjust input[data-part=hex]{flex:1 1 64px;inline-size:64px;max-inline-size:96px}
.adjust input[data-part=family]{flex:1 1 100%;inline-size:100%}
.num{display:inline-flex;align-items:center;gap:4px;font-size:var(--size-type-meta,.75rem);line-height:1}
.swatch{display:block;block-size:48px;border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px);overflow:hidden;background:repeating-conic-gradient(#fff 0 25%,#c4c4c4 0 50%) 0 0/12px 12px}
.swatch span{display:block;block-size:100%}
.sample{font-family:var(--font-sans,system-ui,sans-serif);overflow-wrap:anywhere}
span.sample{font-size:var(--size-type-prose,1rem);line-height:var(--line-height-type-body,1.45)}
.corner{display:block;inline-size:72px;block-size:48px;background:var(--color-surface-2,ButtonFace);border:1px solid var(--color-border-strong,GrayText)}
.length{display:block;block-size:12px;max-inline-size:100%;background:var(--color-text,CanvasText);border-inline-start:1px solid var(--color-text,CanvasText)}
.opacity{display:block;padding:8px;background:var(--color-surface-2,ButtonFace);border-radius:var(--size-radius-ctl,4px)}
.lift{display:block;block-size:40px;margin-block:4px;background:var(--color-surface,Canvas);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px)}
.track{display:block;padding:4px;background:var(--color-surface-2,ButtonFace);border-radius:var(--size-radius-ctl,4px)}
.dot{display:block;inline-size:12px;block-size:12px;border-radius:50%;background:var(--color-text,CanvasText);margin-inline-start:0;transition-property:margin-inline-start}
.token:hover .dot,.token:focus .dot,.token:focus-within .dot{margin-inline-start:calc(100% - 12px)}
.curve{inline-size:96px;block-size:96px;overflow:visible;fill:none}
.curve__axis{stroke:var(--color-border-strong,GrayText);stroke-width:1}
.curve__line{stroke:var(--color-text,CanvasText);stroke-width:2}
.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px}
.panel{background:var(--color-bg,Canvas);color:var(--color-text,CanvasText);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px);padding:12px;display:grid;gap:8px;align-content:start;min-inline-size:0}
.panel h3{font-weight:600}
.pairs{list-style:none;padding:0;display:grid;gap:4px}
.pair{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:2px 8px;font-size:var(--size-type-small,.8125rem)}
.pair__sample{grid-row:span 2;inline-size:72px;padding:6px 8px;text-align:center;border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-ctl,4px);font-size:var(--size-type-small,.8125rem)}
.pair__name{overflow-wrap:anywhere}
.pair__min{grid-column:2 / -1;font-size:var(--size-type-meta,.75rem)}
.pair--low .pair__min{color:var(--color-danger,CanvasText);font-weight:600}
.spec{display:grid;gap:12px;max-inline-size:80ch}
.spec h2{margin-block-start:8px}
.spec h3{font-size:var(--size-type-prose,1rem);font-weight:600;margin-block-start:16px;padding-block-end:6px;border-block-end:1px solid var(--color-border,GrayText)}
.spec h4{font-size:var(--size-type-body,.875rem);font-weight:600;margin-block-start:8px}
.spec li + li,.spec li > ul,.spec li > ol{margin-block-start:4px}
.spec .contents{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.scroll{overflow-x:auto;max-inline-size:100%;border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px)}
table{border-collapse:collapse;inline-size:100%;background:var(--color-surface,Canvas);font-size:var(--size-type-small,.8125rem)}
th,td{padding:6px 8px;text-align:start;vertical-align:top;border-block-end:1px solid var(--color-border,GrayText)}
th{font-size:var(--size-type-meta,.75rem);font-weight:600;color:var(--color-text-muted,GrayText);background:var(--color-surface-2,ButtonFace)}
tbody tr:last-child td{border-block-end:0}
.tokref{text-decoration-style:dotted}
dialog{inline-size:min(640px,calc(100% - 32px));background:var(--color-surface,Canvas);color:var(--color-text,CanvasText);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px);box-shadow:var(--shadow-pop,none);padding:16px}
dialog[open]{display:grid;gap:12px}
dialog::backdrop{background:var(--color-scrim,rgb(0 0 0 / .45))}
dialog h2{border:0;padding:0}
dialog textarea{inline-size:100%;resize:vertical;background:var(--color-bg,Field);color:var(--color-text,FieldText);border:1px solid var(--color-border-strong,GrayText);border-radius:var(--size-radius-ctl,4px);padding:8px;line-height:var(--line-height-type-small,1.45)}
.dialog__actions{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.dialog__actions output{margin-inline-end:auto;color:var(--color-text-muted,GrayText)}
footer{max-inline-size:1240px;margin-inline:auto;padding:0 16px 32px;font-size:var(--size-type-small,.8125rem)}
@media (prefers-reduced-motion:reduce){.dot{transition-duration:1ms!important}}
${examples.css ?? ""}
`;

  /* -------- the document */
  const nav = [...groups.map((g) => ({ id: g.id, html: t(`section.${g.id}`) })), ...(spec ? [{ id: "spec", html: t("section.spec") }] : [])];
  const pageData = { name: data.name, version: data.version, locale: LOCALE, messages, combos, byKey, meta, contrast: Object.fromEntries(contrast.map(([c, pairs]) => [c, pairs.map((p) => ({ of: p.of, min: p.min }))])) };
  const html = `<!doctype html>
<html lang="${LOCALE}" dir="${DIRECTION}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t("page.title", { name: data.name, version: data.version })}</title>
<style>${style}</style>
<noscript><style>.adjust,.adjustbar{display:none}</style></noscript>
</head>
<body>
<header class="band">
<h1>${t("page.heading", { name: data.name })} <span class="mono">${esc(data.version)}</span></h1>
<ul class="modifiers muted">${names.map((m) => `<li class="mono">${t("modifier.contexts", { modifier: m, contexts: listFormat.format(modifiers[m].contexts) })}</li>`).join("")}</ul>
${verdict}
<nav aria-label="${t("nav.label")}"><ul>${nav.map((n) => `<li><a href="#${n.id}">${n.html}</a></li>`).join("")}</ul></nav>
</header>
<div class="adjustbar" role="group" aria-label="${t("adjust.bar")}">
<output id="adjust-changed">${t("adjust.none")}</output>
<output id="adjust-low"></output>
<output id="adjust-result"></output>
<span class="adjustbar__actions">${served ? `<button type="button" id="adjust-save" class="primary" disabled>${t("adjust.save")}</button>` : ""}<button type="button" id="adjust-show" disabled>${t("adjust.show")}</button><button type="button" id="adjust-reset" disabled>${t("adjust.reset")}</button></span>
</div>
<main>
${sections.join("\n")}
${spec ? `<section id="spec" class="spec" aria-labelledby="h-spec"><h2 id="h-spec">${t("section.spec")}</h2><nav aria-label="${t("spec.contents")}"><ul class="contents">${spec.contents.map((c) => `<li><a href="#${c.id}">${c.html}</a></li>`).join("")}</ul></nav>${spec.html}</section>` : ""}
</main>
<footer><p class="muted">${t("page.built")}</p></footer>
<dialog id="adjust-dialog" aria-labelledby="adjust-dialog-title">
<h2 id="adjust-dialog-title">${t("adjust.dialog.title")}</h2>
<p>${t(served ? "adjust.dialog.noteServed" : "adjust.dialog.note")}</p>
<textarea id="adjust-json" class="mono" rows="14" readonly spellcheck="false" aria-label="${t("adjust.dialog.json")}"></textarea>
<div class="dialog__actions"><output id="adjust-copied"></output><button type="button" id="adjust-copy">${t("adjust.copy")}</button><form method="dialog"><button>${t("adjust.close")}</button></form></div>
</dialog>
<script type="application/json" id="preview-data">${JSON.stringify(pageData).replace(/</g, "\\u003c")}</script>
<script>(${client})((${shared})(), JSON.parse(document.getElementById("preview-data").textContent));</script>
</body>
</html>
`;
  return { html, out, tokens: tokenNames.length, examples: tokenNames.filter(ruleFor).length, problems: problems.length };
}

/** Writes the page to preview/<system>/index.html. */
async function build(dir) {
  const page = await render(dir);
  mkdirSync(page.out, { recursive: true });
  writeFileSync(join(page.out, "index.html"), page.html);
  return { ...page, file: join(page.out, "index.html") };
}

/* ---------------------------------------------------------------- saving */
// A change is { file, token, $value }. It is written only into a token file the system's resolver names, only to a
// token that file already holds with a value of its own (not an alias), and only as a value of the token's $type.
// The rest of the file, its order and every $description stay as they are.
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const dimensionOk = (v, units) => v && typeof v === "object" && isNum(v.value) && units.includes(v.unit) && Object.keys(v).length === 2;
const VALID = {
  color: (v) => v && v.colorSpace === "srgb" && Array.isArray(v.components) && v.components.length === 3 && v.components.every((c) => isNum(c) && c >= 0 && c <= 1) && (v.alpha === undefined || (isNum(v.alpha) && v.alpha >= 0 && v.alpha <= 1)) && (v.hex === undefined || v.hex === "#" + v.components.map(S.hex2).join("")),
  dimension: (v) => dimensionOk(v, ["px", "rem"]) && v.value >= 0,
  duration: (v) => dimensionOk(v, ["ms", "s"]) && v.value >= 0,
  number: (v) => isNum(v) && v >= 0,
  fontWeight: (v) => isNum(v) && v >= 1 && v <= 1000,
  cubicBezier: (v) => Array.isArray(v) && v.length === 4 && v.every(isNum) && v[0] >= 0 && v[0] <= 1 && v[2] >= 0 && v[2] <= 1,
  fontFamily: (v) => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === "string" && s.trim() && !/["\\{}]/.test(s)),
  shadow: (v, old) => v && typeof v === "object" && v.color === old.color && ["offsetX", "offsetY", "blur", "spread"].every((k) => dimensionOk(v[k], ["px", "rem"])) && v.blur.value >= 0,
};

function saveChanges(dir, body) {
  const data = resolveSystem(dir);
  if (body?.version !== data.version) throw new Error(`the page shows ${body?.version}, the files are at ${data.version}: reload the page`);
  if (!Array.isArray(body.changes) || !body.changes.length || body.changes.length > 500) throw new Error("no changes");
  const allowed = new Set(data.combinations.flatMap((c) => Object.values(c.tokens).map((tk) => tk.file)));
  const files = new Map();
  for (const c of body.changes) {
    if (!c || typeof c.file !== "string" || typeof c.token !== "string" || !allowed.has(c.file)) throw new Error(`${c?.file} is not a token file of this system`);
    if (!files.has(c.file)) files.set(c.file, JSON.parse(readFileSync(join(dir, c.file), "utf8")));
    const tokens = files.get(c.file);
    const old = tokens[c.token];
    if (!old || c.token.startsWith("$") || typeof old !== "object" || !("$value" in old)) throw new Error(`${c.file} has no token ${c.token}`);
    if (typeof old.$value === "string" && old.$value.startsWith("{")) throw new Error(`${c.token} follows another token: change that one`);
    if (!VALID[old.$type]?.(c.$value, old.$value)) throw new Error(`${c.token}: not a ${old.$type} value`);
    old.$value = c.$value;
  }
  for (const [file, tokens] of files) writeFileSync(join(dir, file), JSON.stringify(tokens, null, 2) + "\n");
  return body.changes.length;
}

/* ---------------------------------------------------------------- serving */
// Local only: it listens on 127.0.0.1, builds each page when it is asked for, and accepts a save only from its own page.
function serve(dirs, port) {
  const bySystem = new Map(dirs.map((d) => [basename(d), d]));
  const send = (res, status, type, body) => {
    res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
    res.end(body);
  };
  const json = (res, status, body) => send(res, status, "application/json; charset=utf-8", JSON.stringify(body));
  createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const [, system, rest] = url.pathname.match(/^\/([\w-]+)\/(save)?$/) ?? [];
      if (url.pathname === "/") {
        res.writeHead(302, { location: `/${[...bySystem.keys()][0]}/` });
        return res.end();
      }
      const dir = bySystem.get(system);
      if (!dir) return send(res, 404, "text/plain; charset=utf-8", "Not found");
      if (!rest && req.method === "GET") return send(res, 200, "text/html; charset=utf-8", (await render(dir, { served: true })).html);
      if (rest && req.method === "POST") {
        const host = `http://${req.headers.host}`;
        if (req.headers.origin !== host || !String(req.headers["content-type"]).startsWith("application/json")) return json(res, 403, { error: "only this page can save" });
        let raw = "";
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 1_000_000) return json(res, 413, { error: "too large" });
        }
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return json(res, 400, { error: "not JSON" });
        }
        try {
          const saved = saveChanges(dir, body);
          console.log(`saved ${saved} value(s) in ${relative(repo, dir).split("\\").join("/")}`);
          return json(res, 200, { saved });
        } catch (e) {
          return json(res, 400, { error: e.message });
        }
      }
      send(res, 405, "text/plain; charset=utf-8", "Method not allowed");
    } catch (e) {
      send(res, 500, "text/plain; charset=utf-8", e.message);
    }
  }).listen(port, "127.0.0.1", () => console.log(`preview at http://127.0.0.1:${port}/ (Ctrl+C to stop)`));
}

/* ---------------------------------------------------------------- run */
const args = process.argv.slice(2);
const serving = args.includes("--serve");
const portAt = args.indexOf("--port");
const port = portAt >= 0 ? Number(args[portAt + 1]) : 5310;
const asked = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--port");
const systemsDir = join(repo, "systems");
const dirs = asked.length ? asked.map((a) => resolve(a)) : readdirSync(systemsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(systemsDir, d.name, "tokens.resolver.json"))).map((d) => join(systemsDir, d.name));
if (serving) serve(dirs, port);
else {
  let failed = 0;
  for (const dir of dirs) {
    try {
      const built = await build(dir);
      console.log(`${relative(repo, built.file).split("\\").join("/")}  ${built.tokens} tokens, ${built.examples} with an example${built.problems ? `, ${built.problems} check problem(s) shown on the page` : ""}`);
    } catch (e) {
      console.error(`FAIL ${dir}: ${e.message}`);
      failed++;
    }
  }
  process.exit(failed ? 1 : 0);
}
