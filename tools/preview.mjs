// Builds a page that shows a design system: its tokens drawn and in use, its contrast pairs, and its specification.
// Tooling, not part of any definition: plain Node 20 or later, no dependencies.
//
//   node tools/preview.mjs                  every system in systems/
//   node tools/preview.mjs systems/self     one system
//   node tools/preview.mjs --serve          the same pages from a local server, http://127.0.0.1:5310/ (--port to change),
//                                           where adjusted values can be saved into the token files and committed, and
//                                           the specification's links open the repository's files (at /~/<path>)
//   node tools/preview.mjs --site <folder>  a static site in <folder>, for any static host: a page per system, an index,
//                                           and the repository's tracked files at ~/<path>, markdown drawn as pages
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
// release, so the specification, where it states the value, the version and the changelog change with it. "Commit"
// saves what is still unsaved, shows the system's files that differ from HEAD and the check's verdict, and commits
// those files, as they are on disk, with the message written there; it refuses while the check reports a problem, and
// it never pushes.
//
// Components: a system's components/*.json, as the check resolved them, are drawn in every variant, size and state,
// straight from their data. Nothing here is a component's code; a cell is a still picture of one resolved look.
//
// The page's own colors and fonts are the system's (`color-bg`, `color-surface`, `color-border`, `color-text`,
// `color-text-muted`, `font-sans`, `font-mono`) where it has tokens by those names, and the browser's own where it does not.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, join, posix, relative, resolve } from "node:path";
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
  "section.overview": "Overview",
  "section.colors": "Colors",
  "section.contrast": "Contrast",
  "section.typography": "Typography",
  "section.spacing": "Spacing",
  "section.radius": "Corner radius",
  "section.shadows": "Shadows",
  "section.opacity": "Opacity",
  "section.timing": "Timing",
  "section.assets": "Assets",
  "section.files": "Files",
  "section.spec": "Specification",
  "overview.cover": "{name}: {tagline}",
  "assets.intro": "The wordmark, set from the tokens as the specification's Identity describes it, in each mode; and the standalone file.",
  "assets.wordmarkIn": "The wordmark in {context}",
  "assets.file": "The standalone file, {file}",
  "assets.logoAlt": "The hazylua wordmark, as a standalone file",
  "files.intro": "The system's definition files: the specification, the tokens and how they combine, the components, the assets and the check.",
  "section.components": "Components",
  "components.intro.one": "Every component the specification names, under its groups. {count} is defined as data and drawn here from its file, not from code: the values of its largest axis down the side, its states across, in every context whose tokens change its look. The rest are still prose.",
  "components.intro.other": "Every component the specification names, under its groups. {count} are defined as data and drawn here from their files, not from code: the values of each one's largest axis down the side, its states across, in every context whose tokens change its look. The rest are still prose.",
  "component.data": "Defined as data in {file}",
  "component.prose": "Prose only: not yet defined as data",
  "component.rest": "at rest",
  "component.axis": "{axis} {value}",
  "sample.label": "Save",
  "sample.iconLabel": "Close",
  "sample.text": "Saved three values.",
  "sample.word": "Live",
  "sample.title": "Could not refresh",
  "sample.message": "The last good values stay on screen.",
  "sample.detail": "metrics.internal:443",
  "component.examples": "Examples",
  "component.anatomy": "Anatomy",
  "component.every": "Every variant and state",
  "component.eyebrow": "{system} {version} · {place}",
  "component.core": "component",
  "component.extension": "{name} extension",
  "component.optional": "optional",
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
  "adjust.commit": "Commit",
  "commit.dialog.title": "Commit the changes",
  "commit.dialog.note": "Commits these files of the system, as they are on disk now, to the current branch. Nothing is pushed.",
  "commit.files": "Files",
  "commit.none": "Nothing to commit: no file of the system differs from the last commit.",
  "commit.release": "VERSION is unchanged. A changed value is a release: change the specification where it states the value, the version and the changelog, then commit them together.",
  "commit.blocked.one": "The check reports {count} problem. Fix it before committing.",
  "commit.blocked.other": "The check reports {count} problems. Fix them before committing.",
  "commit.message": "Message",
  "commit.defaultTokens": "Adjust {name} values: {tokens}",
  "commit.defaultFiles": "Change {name}: {files}",
  "commit.confirm": "Commit",
  "commit.cancel": "Cancel",
  "commit.loading": "Reading the changes",
  "commit.committing": "Committing",
  "commit.done": "Committed {commit} to {branch}. Nothing was pushed.",
  "commit.failed": "Not committed: {reason}",
  "file.folder": "Files in {path}",
  "site.title": "Design systems",
  "site.intro": "Each system's tokens, contrast, components and specification, built from its definition.",
  "site.system": "{name} {version}",
  "site.files": "The repository's files",
  "component.onGround": "On {ground}, where its look differs ({choices})",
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
  /** A side of a pair is a token's name, the 12% tint of one token over another, or one token moved toward another. */
  const sideHex = (side, tokens) => {
    if (typeof side === "string") return hexOf(side, tokens);
    if (side.mix) {
      const [a, b] = side.mix.slice(0, 2).map((n) => sideHex(n, tokens));
      return a && b ? tint(b, a, side.mix[2]) : null;
    }
    const [color, base] = side.tint.map((n) => hexOf(n, tokens));
    return color && base ? tint(color, base) : null;
  };
  const sideCss = (side) =>
    typeof side === "string" ? `var(--${side})` : side.mix ? `color-mix(in srgb,${sideCss(side.mix[0])},${sideCss(side.mix[1])} ${Math.round(side.mix[2] * 10000) / 100}%)` : `color-mix(in srgb,var(--${side.tint[0]}) 12%,var(--${side.tint[1]}))`;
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
    if ($("adjust-commit")) $("adjust-commit").disabled = !list.length && !DATA.pending;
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
  const post = async (path, body) => {
    const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const answer = await response.json();
    if (!response.ok) throw new Error(answer.error || response.statusText);
    return answer;
  };
  const params = new URLSearchParams(location.search);
  const save = $("adjust-save");
  if (save) {
    const saved = Number(params.get("saved"));
    if (saved > 0) $("adjust-result").textContent = message("adjust.saved", { count: saved });
    save.addEventListener("click", async () => {
      save.disabled = true;
      $("adjust-result").textContent = message("adjust.saving");
      try {
        const body = await post("save", { version: DATA.version, changes: changes() });
        location.replace(`${location.pathname}?saved=${body.saved}${location.hash}`);
      } catch (e) {
        $("adjust-result").textContent = message("adjust.notSaved", { reason: e.message });
        save.disabled = !changes().length;
      }
    });
  }

  // Commit saves what is still unsaved, then shows what git would commit and the check's verdict; it commits on
  // confirmation. Closed without committing, the page is built again from what was saved.
  const commit = $("adjust-commit");
  if (commit) {
    const dialog = $("commit-dialog");
    const confirm = $("commit-confirm");
    const listFormat = new Intl.ListFormat(DATA.locale, { style: "narrow", type: "unit" });
    const items = (list) => list.map((text) => Object.assign(document.createElement("li"), { textContent: text }));
    let files = [];
    let savedNow = 0;
    let committed = false;
    if (params.get("committed")) $("adjust-result").textContent = message("commit.done", { commit: params.get("committed"), branch: params.get("branch") ?? "" });
    commit.addEventListener("click", async () => {
      commit.disabled = true;
      $("adjust-result").textContent = message("commit.loading");
      try {
        const list = changes();
        if (list.length) savedNow = (await post("save", { version: DATA.version, changes: list })).saved;
        const response = await fetch("status", { cache: "no-store" });
        const status = await response.json();
        if (!response.ok) throw new Error(status.error || response.statusText);
        files = status.files;
        $("commit-files").replaceChildren(...items(files));
        $("commit-files").hidden = !files.length;
        $("commit-none").hidden = files.length > 0;
        $("commit-release").hidden = !status.releaseUnchanged;
        $("commit-blocked").hidden = !status.problems.length;
        $("commit-blocked").textContent = status.problems.length ? message("commit.blocked", { count: status.problems.length }) : "";
        $("commit-problems").replaceChildren(...items(status.problems));
        $("commit-message").value = status.tokens.length
          ? message("commit.defaultTokens", { name: DATA.name, tokens: listFormat.format(status.tokens) })
          : message("commit.defaultFiles", { name: DATA.name, files: listFormat.format(files.map((f) => f.split("/").pop())) });
        confirm.disabled = !files.length || status.problems.length > 0;
        $("commit-result").textContent = "";
        $("adjust-result").textContent = "";
        dialog.showModal();
      } catch (e) {
        $("adjust-result").textContent = message("commit.failed", { reason: e.message });
      }
      commit.disabled = false;
    });
    confirm.addEventListener("click", async () => {
      confirm.disabled = true;
      $("commit-result").textContent = message("commit.committing");
      try {
        const body = await post("commit", { files, message: $("commit-message").value });
        committed = true;
        location.replace(`${location.pathname}?committed=${encodeURIComponent(body.commit)}&branch=${encodeURIComponent(body.branch)}${location.hash}`);
      } catch (e) {
        $("commit-result").textContent = message("commit.failed", { reason: e.message });
        confirm.disabled = false;
      }
    });
    dialog.addEventListener("close", () => {
      if (!committed && savedNow) location.replace(`${location.pathname}?saved=${savedNow}${location.hash}`);
    });
  }
  render();
}

/* ---------------------------------------------------------------- markdown */
// The subset the specifications use: headings, paragraphs, nested lists, tables, code, bold, emphasis and links.
function markdown(source, { tokenNames, linkBase, link = (h) => h }) {
  const contents = [];
  const slug = (s) => "spec-" + s.toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  const href = (h) => (/^(https?:|#|mailto:)/.test(h) ? h : linkBase + link(h));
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

/** The components a specification names: its Components section's groups (its ### headings) and, in each, the
 *  entries that start with a bold name ("**Button.**", "- **Dot.**"), each with its markdown, nested lines dedented. */
function componentCatalogue(text) {
  const start = text.search(/^## \d+\. Components\s*$/m);
  if (start < 0) return [];
  const rest = text.slice(start).split("\n").slice(1);
  const end = rest.findIndex((l) => /^## /.test(l));
  const groups = [];
  let entry = null;
  for (const line of end < 0 ? rest : rest.slice(0, end)) {
    const heading = line.match(/^### (.+)$/);
    if (heading) {
      groups.push({ title: heading[1].trim(), entries: [] });
      entry = null;
      continue;
    }
    const named = line.match(/^(- )?\*\*([^*]+?)\.?\*\*/);
    if (named && groups.length) {
      entry = { name: named[2], slug: named[2].toLowerCase().replace(/[^a-z0-9]+/g, "-"), bullet: Boolean(named[1]), lines: [named[1] ? line.slice(2) : line] };
      groups.at(-1).entries.push(entry);
      continue;
    }
    if (entry) entry.lines.push(entry.bullet && line.startsWith("  ") ? line.slice(2) : line);
  }
  for (const g of groups) for (const e of g.entries) e.md = e.lines.join("\n").trim();
  return groups.filter((g) => g.entries.length);
}

/* ---------------------------------------------------------------- one system's page */
/* ---------------------------------------------------------------- a resolved look in CSS */
// Shared by the component drawings below and by tools/adapters/html.mjs, which draws whole resolved interfaces.
// A value in CSS: a reference becomes its variable, so a cell follows an adjusted token like everything else.
const cssVar = (v) => `var(--${v.slice(1, -1)})`;
const pct = (n) => `${Math.round(n * 10000) / 100}%`;
// A resolved value (the HTML adapter draws resolved interfaces with these) is written as itself: a dimension
// { value, unit } as its CSS length, a color #rrggbb or #rrggbbaa as it is.
const cssLen = (v) => (typeof v === "number" ? `${v}px` : v === "auto" ? "auto" : v && typeof v === "object" && v.unit ? `${v.value}${v.unit}` : cssVar(v));
const cssColor = (v) => {
  if (v === undefined || v === "transparent") return "transparent";
  if (v === "current") return "currentColor";
  if (typeof v === "string") return v.startsWith("{") ? cssVar(v) : /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v) ? v : "transparent";
  if (v.mix) return `color-mix(in srgb,${cssColor(v.mix[0])},${cssColor(v.mix[1])} ${pct(v.mix[2])})`;
  if (v.alpha) return `color-mix(in srgb,${cssColor(v.alpha[0])} ${pct(v.alpha[1])},transparent)`;
  return "transparent";
};
const FLEX = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline", "space-between": "space-between" };
const SIDES = ["block-start", "block-end", "inline-start", "inline-end"];
const CORNERS = { "start-start": "border-start-start-radius", "start-end": "border-start-end-radius", "end-start": "border-end-start-radius", "end-end": "border-end-end-radius" };
const radiusCss = (r) => (r === "full" ? "9999px" : cssLen(r));
/** An extent in CSS. One that depends on an input reads the drawing's inputs; one in lines asks how tall a line is. */
const cssExtent = (v, inputs = {}, lines) => {
  if (v === "hug") return "auto";
  if (v === "fill") return "100%";
  if (v && typeof v === "object") {
    if (v.fraction !== undefined) return pct(v.fraction);
    if (v.input !== undefined) return pct(Math.max(0, Math.min(1, Number(inputs[v.input] ?? 0.6))));
    if (v.lines !== undefined) return lines ? lines(v.lines) : "auto";
    if (v.characters !== undefined) return `${v.characters}ch`;
  }
  return cssLen(v);
};
function boxCss(s, ground, inputs, lines, parent) {
  const overlay = s.position === "overlay";
  // A drawing has no layers of its own: an anchored part is drawn after its anchor, at its offset, and a page part
  // as a stretch of page tall enough to show what it places.
  const anchored = s.position === "anchored";
  const page = s.position === "page";
  const d = ["display:inline-flex", "box-sizing:border-box", "flex:none", `position:${overlay ? "absolute" : s.position === "sticky" ? "sticky" : "relative"}`];
  // A grid lays its children in explicit cells. It grows past a narrow place to its content, as a table does, so the
  // place around it scrolls instead of cutting a column.
  if (s.columns !== undefined) {
    d[0] = "display:inline-grid";
    const c = s.columns;
    const count = typeof c === "number" ? c : c.input !== undefined ? Math.max(1, Math.round(Number(inputs?.[c.input]) || 1)) : null;
    // A row of its holder's grid lays its cells in the holder's columns, so a table's columns line up.
    if (c === "parent") d.push("display:grid", "grid-column:1/-1", "grid-template-columns:subgrid");
    else if (c.tracks) d.push(`grid-template-columns:${c.tracks.map((t) => (t === "fill" ? "minmax(min-content,1fr)" : t === "hug" ? "max-content" : `repeat(${Array.isArray(inputs?.[t.repeat]) ? inputs[t.repeat].length || 1 : 3},max-content)`)).join(" ")}`);
    else d.push(count ? `grid-template-columns:repeat(${count},minmax(max-content,1fr))` : `grid-template-columns:repeat(auto-fill,minmax(min(100%,${cssLen(c.min)}),1fr))`);
  }
  if (s.span) d.push(s.span === "rest" ? "grid-column:2/-1" : "grid-column:1/-1");
  if (s.visible === false) d.push(anchored ? "display:none" : "visibility:hidden");
  if (anchored && s.offset !== undefined) d.push(`margin-block-start:${cssLen(s.offset)}`);
  if (page) d.push("min-block-size:240px", "z-index:0");
  if (s.direction) d.push(`flex-direction:${s.direction}`);
  if (s.align) d.push(`align-items:${FLEX[s.align]}`);
  if (s.justify) d.push(`justify-content:${FLEX[s.justify]}`);
  if (s["align-self"]) d.push(`align-self:${FLEX[s["align-self"]]}`);
  if (s.wrap) d.push("flex-wrap:wrap");
  if (s.grow) d.push("flex:1 1 0", "min-inline-size:0");
  if (s.clip) d.push("overflow:hidden");
  if (s["text-size"]) d.push(`font-size:${cssVar(s["text-size"])}`);
  for (const prop of ["gap", "padding-block", "padding-inline", "padding-block-start", "padding-block-end", "padding-inline-start", "padding-inline-end"]) if (s[prop] !== undefined) d.push(`${prop}:${cssLen(s[prop])}`);
  for (const [prop, css] of [["min-width", "min-inline-size"], ["min-height", "min-block-size"]]) if (s[prop] !== undefined) d.push(`${css}:${cssLen(s[prop])}`);
  for (const [prop, css] of [["max-width", "max-inline-size"], ["max-height", "max-block-size"]]) if (s[prop] !== undefined) d.push(`${css}:${cssExtent(s[prop], inputs, lines)}`);
  // An overlay held between two insets takes its size from them.
  const heldInline = overlay && s["inset-inline-start"] !== undefined && s["inset-inline-end"] !== undefined;
  const heldBlock = overlay && s["inset-block-start"] !== undefined && s["inset-block-end"] !== undefined;
  if (s.columns !== undefined && s.width === "fill") d.push("min-inline-size:100%");
  else if (s.width !== undefined && !(heldInline && s.width === "fill")) d.push(`inline-size:${cssExtent(s.width, inputs, lines)}`);
  // Filling a row's height is stretching across it: 100% of a row that hugs its content resolves to auto, so a part
  // that fills a row which grows (a field whose text wraps) would keep its own content's height.
  const stretched = s.height === "fill" && parent?.direction === "row" && !overlay;
  if (stretched && !s["align-self"]) d.push("align-self:stretch");
  if (s.height !== undefined && !stretched && !(heldBlock && s.height === "fill") && !(page && s.height === "fill")) d.push(`block-size:${cssExtent(s.height, inputs, lines)}`);
  for (const side of SIDES) {
    const v = s[`inset-${side}`];
    if (v === undefined) continue;
    if (v && typeof v === "object" && v.at !== undefined) d.push(`inset-${side}:${pct(v.at)}`);
    else if (v && typeof v === "object" && v.along !== undefined) {
      const share = Math.max(0, Math.min(1, Number(inputs?.[v.along] ?? 0.6)));
      const own = side.startsWith("inline") ? cssExtent(s.width, inputs) : cssExtent(s.height, inputs);
      d.push(`inset-${side}:calc((100% - ${own}) * ${share})`);
    } else d.push(`inset-${side}:${cssLen(v)}`);
  }
  if (s.radius !== undefined) {
    if (s.radius && typeof s.radius === "object") for (const [corner, css] of Object.entries(CORNERS)) d.push(`${css}:${s.radius[corner] === undefined ? "0" : radiusCss(s.radius[corner])}`);
    else d.push(`border-radius:${radiusCss(s.radius)}`);
  }
  if (s.fill) d.push(`background-color:${cssColor(s.fill)}`);
  // A grid's lines are its gaps, showing its own color through; every cell holds an opaque tile over it.
  if (s["rule-width"] !== undefined) d.push(`gap:${cssLen(s["rule-width"])}`, `background-color:${cssColor(s["rule-color"] ?? "transparent")}`);
  if (s.pattern) {
    const color = cssColor(s.pattern.color);
    const gap = s.pattern.gap === undefined ? "8px" : cssLen(s.pattern.gap);
    if (s.pattern.kind === "hatch") d.push(`background-image:repeating-linear-gradient(45deg,${color} 0 0.5px,transparent 1.5px ${gap})`);
    else d.push(`background-image:radial-gradient(circle,${color} 0.75px,transparent 1px)`, "background-size:4px 100%", "background-repeat:repeat-x", "background-position:0 50%");
  }
  if (s.foreground) d.push(`color:${cssColor(s.foreground)}`);
  if (s["border-width"] !== undefined) d.push(`border:${cssLen(s["border-width"])} ${s["border-style"] ?? "solid"} ${cssColor(s["border-color"] ?? "transparent")}`);
  for (const side of SIDES) {
    if (s[`border-${side}-width`] !== undefined) d.push(`border-${side}-width:${cssLen(s[`border-${side}-width`])}`);
    if (s[`border-${side}-color`] !== undefined) d.push(`border-${side}-color:${cssColor(s[`border-${side}-color`])}`);
  }
  if (s["ring-width"]) d.push(`outline:${cssLen(s["ring-width"])} solid ${cssColor(s["ring-color"] ?? "current")}`, `outline-offset:${cssLen(s["ring-offset"] ?? 0)}`);
  if (s.opacity !== undefined) d.push(`opacity:${typeof s.opacity === "number" ? s.opacity : cssVar(s.opacity)}`);
  const shadows = [];
  if (s.shadow && s.shadow !== "none") shadows.push(cssVar(s.shadow));
  if (s["inset-ring-width"]) shadows.push(`inset 0 0 0 ${cssLen(s["inset-ring-width"])} ${cssColor(s["inset-ring-color"] ?? "current")}`);
  if (shadows.length) d.push(`box-shadow:${shadows.join(",")}`);
  if (s.cursor) d.push(`cursor:${s.cursor}`);
  if (s.scroll === "inline") d.push("overflow-x:auto");
  if (s.scroll === "block") d.push("overflow-y:auto");
  if (s.transition !== undefined) {
    const time = typeof s.transition === "number" ? `${s.transition}ms` : cssVar(s.transition);
    d.push(`transition:background-color ${time},border-color ${time},color ${time}`);
  }
  if (s.effect === "wave") d.push(`--fx-fill:${s.fill && s.fill !== "transparent" ? cssColor(s.fill) : cssColor(ground)}`);
  if (s.effect === "pulse" || s.effect === "glow") {
    d.push(`--fx-color:${cssColor(s["effect-color"] ?? s.fill)}`);
    if (s["effect-duration"] !== undefined) d.push(`--fx-duration:${typeof s["effect-duration"] === "number" ? `${s["effect-duration"]}ms` : cssVar(s["effect-duration"])}`);
    if (s["effect-spread"] !== undefined) d.push(`--fx-spread:${cssLen(s["effect-spread"])}`);
  }
  return d.join(";");
}
function textCss(s) {
  const d = [];
  if (s.font && s.font !== "inherit") d.push(`font-family:${cssVar(s.font)}`);
  if (s.size && s.size !== "inherit") d.push(`font-size:${cssVar(s.size)}`);
  if (s.weight && s.weight !== "inherit") d.push(`font-weight:${s.weight}`);
  if (s.color) d.push(`color:${s.color === "current" ? "inherit" : cssColor(s.color)}`);
  // A line has no line height (the axiom); a paragraph takes its type step's.
  d.push(s.flow === "paragraph" && s.size && s.size !== "inherit" ? `line-height:var(--line-height-${s.size.slice(6, -1)})` : s.flow === "paragraph" ? "line-height:inherit" : "line-height:1");
  if (s.wrap === false) d.push("white-space:nowrap");
  if (s.overflow === "truncate") d.push("overflow:hidden", "text-overflow:ellipsis", "min-inline-size:0");
  if (s.overflow === "scroll") d.push("overflow:auto", "min-inline-size:0");
  if (s.decoration === "underline") d.push("text-decoration-line:underline", `text-underline-offset:${cssLen(s["decoration-offset"] ?? 0)}`, `text-decoration-thickness:${cssLen(s["decoration-thickness"] ?? 1)}`);
  // A look's own tracking wins; otherwise text at a type step takes the step's, from the system's tracking rule.
  if (s.tracking !== undefined) d.push(`letter-spacing:${s.tracking}em`);
  else if (typeof s.size === "string" && s.size.startsWith("{size-type-")) d.push(`letter-spacing:calc(var(--tracking-type-${s.size.slice(11, -1)},0) * 1em)`);
  if (s.case === "upper") d.push("text-transform:uppercase");
  if (s.font === "{font-mono}") d.push("font-variant-ligatures:none");
  if (s.numeric === "tabular") d.push("font-variant-numeric:tabular-nums");
  if (s.align) d.push(`text-align:${s.align}`);
  if (s.direction === "ltr") d.push("direction:ltr", "unicode-bidi:isolate");
  if (s["align-self"]) d.push(`align-self:${FLEX[s["align-self"]]}`);
  return d.join(";");
}
// The Room's glass (STYLES.md, Desk and Room): a part that declares surface "room" draws color-room at opacity-room
// with a blur where the platform can blur what lies behind; opaque color-room where it cannot, or the reader asks for
// less transparency or more contrast, and in print; the system colors under forced colors.
const ROOM_CSS = "[data-surface=room]{-webkit-backdrop-filter:blur(var(--size-room-blur));backdrop-filter:blur(var(--size-room-blur))}@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){[data-surface=room]{background-color:color-mix(in srgb,var(--color-room) calc(var(--opacity-room) * 100%),transparent)!important}}@media (prefers-reduced-transparency:reduce),(prefers-contrast:more),print{[data-surface=room]{background-color:var(--color-room)!important;-webkit-backdrop-filter:none;backdrop-filter:none}}@media (forced-colors:active){[data-surface=room]{background-color:Canvas!important;-webkit-backdrop-filter:none;backdrop-filter:none}}";
// Icons are drawn from the system's icon catalog (the check's JSON carries it): each glyph on its grid, its stroke a
// fixed width whatever the icon's size (vector-effect keeps it from scaling), filled glyphs filled.
let iconCatalog = null;
const ICON_STROKE = "var(--size-icon-stroke, 1.25px)";
const svgAttrs = (a) => Object.entries(a).map(([k, v]) => `${k}="${esc(String(v))}"`).join(" ");
const glyph = (s) => {
  const glyphs = iconCatalog?.glyphs ?? {};
  const g = glyphs[s.glyph] ?? glyphs.x;
  const grid = iconCatalog?.grid ?? 24;
  const style = [s.color && s.color !== "current" ? `color:${cssColor(s.color)}` : "", s.visible === false ? "visibility:hidden" : ""].filter(Boolean).join(";");
  const paint = g?.fill ? `fill="currentColor" stroke="none"` : `fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:${ICON_STROKE}"`;
  const body = (g?.nodes ?? []).map(([tag, a]) => `<${tag} ${svgAttrs(a)} ${paint}/>`).join("");
  return `<svg class="cmp-icon${s.mirror ? " cmp-icon--mirror" : ""}" width="${s.size}" height="${s.size}" viewBox="0 0 ${grid} ${grid}" aria-hidden="true" style="${style}">${body}</svg>`;
};

/** What the system's check resolved: tokens, contrast pairs and results. */
function resolveSystem(dir) {
  const check = join(dir, "tools", "check.mjs");
  if (!existsSync(check)) throw new Error(`${dir} has no tools/check.mjs`);
  const run = spawnSync(process.execPath, [check, "--json"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  try {
    const data = JSON.parse(run.stdout);
    iconCatalog = data.icons ?? iconCatalog;
    return data;
  } catch {
    throw new Error(`${check} --json did not print JSON:\n${run.stdout}${run.stderr}`);
  }
}

/**
 * The page, as HTML. With `served`, it has Save and Commit actions that post to `save` and `commit` beside it.
 * `examplesFrom` is the system folder whose tools/examples.mjs to use, when `dir` is a copy of it: the
 * examples are tooling, not definition, and importing them from one place lets Node reuse the module it loaded.
 * With `focus` ({ tokens: [names], components: [names], contrast: boolean }), it is a still drawing of only those
 * tokens' cards, those components and, with `contrast`, the contrast pairs: no controls, navigation or script, for a
 * tool that shows one change. `data` is what the check resolved, when the caller has it.
 */
async function render(dir, { served = false, site = null, focus = null, data: resolved = null, examplesFrom = dir } = {}) {
  const system = basename(dir);
  const data = resolved ?? resolveSystem(dir);
  iconCatalog = data.icons ?? iconCatalog;

  // The system's examples by name pattern, if it keeps any. The query makes a server read the file again after it changes.
  const examplesFile = join(examplesFrom, "tools", "examples.mjs");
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
    if (tk.alias || focus) return "";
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
    const rows = tk.type === "shadow" || tk.type === "cubicBezier" ? " adjust--rows" : "";
    return `<div class="adjust adjust--${tk.type}${rows}" role="group" aria-label="${label}" data-token="${esc(name)}"${modifier ? ` data-mod="${esc(modifier)}" data-ctx="${esc(context)}"` : ""}>${legend ? `<span class="adjust__legend">${legend}</span>` : ""}${inputs}</div>`;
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

  /* -------- views, as the design-system artifact has them: one per token family */
  const isLineHeight = (n) => n.startsWith("line-height-") && base[`size-${n.slice(12)}`]?.type === "dimension";
  const groups = [
    ["colors", (n) => base[n].type === "color"],
    ["typography", (n) => base[n].type === "fontFamily" || base[n].type === "fontWeight" || (base[n].type === "dimension" && lineHeightOf(n))],
    ["spacing", (n) => base[n].type === "dimension" && !lineHeightOf(n) && !/radius/.test(n)],
    ["radius", (n) => base[n].type === "dimension" && /radius/.test(n)],
    ["shadows", (n) => base[n].type === "shadow"],
    ["opacity", (n) => base[n].type === "number" && !isLineHeight(n)],
    ["timing", (n) => base[n].type === "duration" || base[n].type === "cubicBezier"],
  ]
    .map(([id, test]) => ({ id, names: tokenNames.filter((n) => test(n) && (!focus || focus.tokens?.includes(n))) }))
    .filter((g) => g.names.length);
  const sections = groups.map((g) => `<section id="${g.id}" aria-labelledby="h-${g.id}"><h2 id="h-${g.id}">${t(`section.${g.id}`)}</h2>${g.id === "timing" ? `<p class="note">${t("motion.intro")}</p>` : ""}<div class="grid">${g.names.map(card).join("")}</div></section>`);

  const contrast = Object.entries(data.contrast ?? {});
  const contrastModifier = names.find((m) => contrast.every(([c]) => modifiers[m].contexts.includes(c)));
  if (contrast.length && (!focus || focus.contrast)) {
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
    const at = groups[0]?.id === "colors" ? 1 : 0;
    sections.splice(at, 0, `<section id="contrast" aria-labelledby="h-contrast"><h2 id="h-contrast">${t("section.contrast")}</h2><p class="note">${t("contrast.intro")}</p><div class="panels">${panels}</div></section>`);
    groups.splice(at, 0, { id: "contrast" });
  }

  const specFile = join(dir, "STYLES.md");
  const out = join(repo, "preview", system);
  let spec = null;
  const specText = existsSync(specFile) ? readFileSync(specFile, "utf8").replace(/\r\n/g, "\n") : "";
  // Links in the specification, and in anything taken from it, open the system's files as this page reaches them.
  const specOptions = { tokenNames: new Set(tokenNames), linkBase: served || site ? `../~/${repoPath(dir)}/` : relative(out, dir).split("\\").join("/") + "/", link: site ? site.link(repoPath(dir)) : undefined };
  if (specText) spec = markdown(specText, specOptions);
  /** A file of the system, by its path in the system's folder, as this page links it. */
  const systemFile = (path) => specOptions.linkBase + (specOptions.link ? specOptions.link(path) : path);

  /* -------- components, drawn from their data */
  /** A line part: the drawing's values, or a gentle rise, scaled to their own range; a missing value breaks it. */
  function lineSvg(s, inputs) {
    const values = Array.isArray(inputs.values) ? inputs.values : [4, 5, 4, 6, 5, 7, 8];
    const nums = values.filter((v) => typeof v === "number");
    const [min, max] = [Math.min(...nums), Math.max(...nums)];
    const span = max - min || 1;
    const x = (i) => (values.length > 1 ? (i / (values.length - 1)) * 100 : 50);
    const y = (v) => 8 + (1 - (v - min) / span) * 84;
    const runs = [];
    values.forEach((v, i) => {
      if (typeof v !== "number") return runs.push(null);
      if (!runs.length || runs.at(-1) === null) runs.push([]);
      runs.at(-1).push([x(i), y(v)]);
    });
    const paths = runs.filter(Boolean);
    const wash = s.wash ? paths.map((r) => `<path d="M${r[0][0]} 100L${r.map(([a, b]) => `${a} ${b}`).join("L")}L${r.at(-1)[0]} 100z" fill="currentColor" fill-opacity="${s.wash}" stroke="none"/>`).join("") : "";
    const strokes = paths.map((r) => `<path d="M${r.map(([a, b]) => `${a} ${b}`).join("L")}" fill="none" stroke="currentColor" stroke-width="${typeof s["stroke-width"] === "number" ? s["stroke-width"] : 2}" stroke-linejoin="${s.join ?? "round"}" stroke-linecap="${s.cap ?? "round"}"${s.dash === "dashed" ? ' stroke-dasharray="4 3"' : ""} vector-effect="non-scaling-stroke"/>`).join("");
    const placed = s.position === "overlay" ? ["position:absolute", ...["block-start", "block-end", "inline-start", "inline-end"].filter((side) => s[`inset-${side}`] !== undefined).map((side) => `inset-${side}:${cssLen(s[`inset-${side}`])}`)] : [`inline-size:${cssExtent(s.width, inputs)}`, `block-size:${cssExtent(s.height, inputs)}`];
    const style = [`color:${cssColor(s.stroke)}`, ...placed, "display:block", "overflow:visible"].join(";");
    return `<svg class="cmp-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="${style}">${wash}${strokes}</svg>`;
  }
  const fill = (template, inputs) => template.replace(/\{([a-z][a-z0-9-]*)\}/g, (_, k) => (inputs[k] === undefined ? k : String(inputs[k])));
  /** What a text part says in a drawing: its content, a holder's words, an example's, or the page's sample. */
  function words(component, partName, s, ctx) {
    // A holder's words go where the name comes from, or for a component named by its context, to its first text part.
    const named = component.data["name-from"] === "context" ? component.data.anatomy.find((p) => p.type === "text")?.part : component.data["name-from"];
    if (ctx.override !== undefined && partName === named) return ctx.override;
    if (ctx.text?.[partName] !== undefined) return ctx.text[partName];
    const content = s.content ?? component.data.anatomy.find((p) => p.part === partName)?.content;
    if (content?.startsWith("message:")) return fill(component.data.messages?.[content.slice(8)] ?? content.slice(8), ctx.inputs);
    if (content !== undefined) return fill(content, ctx.inputs);
    if (messages[`sample.${partName}`] !== undefined) return t(`sample.${partName}`);
    if (partName === component.data["name-from"]) return t(ctx.iconOnly ? "sample.iconLabel" : "sample.label");
    return t("sample.text");
  }
  /** One resolved look, as the parts its anatomy lists: optional parts only where a chosen value requires them, or an
   *  example shows them; a part that repeats, three times, or once per item where it is text repeating a list the
   *  drawing has, saying that item. */
  function drawCell(component, cell, ctx = {}) {
    const { anatomy, axes } = component.data;
    const defaults = Object.fromEntries(Object.entries(component.data.inputs ?? {}).filter(([, i]) => i.default !== undefined).map(([k, i]) => [k, i.default]));
    ctx = { ...ctx, inputs: { ...defaults, ...ctx.inputs } };
    const required = new Set([...axes.flatMap((ax) => ax.values[cell.picks[ax.axis]].requires ?? []), ...(ctx.show ?? [])]);
    const present = (p) => !p.optional || required.has(p.part);
    ctx.iconOnly = axes.some((ax) => (ax.values[cell.picks[ax.axis]].requires ?? []).some((r) => anatomy.find((p) => p.part === r)?.type === "icon"));
    // How tall n lines of a box's paragraph text are, with the block padding and border around them.
    const lines = (boxName) => (n) => {
      const inside = (name) => anatomy.filter((p) => p.in === name).flatMap((p) => [p, ...inside(p.part)]);
      const para = inside(boxName).find((p) => (p.type === "text" || p.type === "slot") && cell.parts[p.part].flow === "paragraph" && cell.parts[p.part].size?.startsWith?.("{"));
      if (!para) return "auto";
      const holder = cell.parts[para.in];
      const step = cell.parts[para.part].size.slice(6, -1);
      const pad = (typeof holder["padding-block"] === "number" ? holder["padding-block"] : 0) * 2 + (typeof holder["border-width"] === "number" ? holder["border-width"] : 0) * 2;
      return `calc(${n} * var(--size-${step}) * var(--line-height-${step}) + ${pad}px)`;
    };
    const drawItem = (x, item) => {
      const saved = ctx;
      if (x.type === "component") ctx = { ...ctx, item };
      else {
        const text = { ...ctx.text };
        const inputs = { ...ctx.inputs };
        for (const [k, v] of Object.entries(item)) {
          if (component.data.inputs?.[k]) inputs[k] = v;
          else if (anatomy.some((q) => q.part === k)) text[k] = v;
        }
        ctx = { ...ctx, text, inputs };
      }
      const out = draw(x);
      ctx = saved;
      return out;
    };
    const draw = (p, text) => {
      const s = cell.parts[p.part];
      if (p.type === "box") {
        // A repeated box over a list the drawing has says each item in its text, as a toggle's options do.
        // An item that is an object is a use of a repeated component, or, for a repeated box, the words of its parts and
        // the lists of what repeats inside it; an axis it gives for itself is not drawn here, where a cell has one look.
        const each = (x) => (["text", "component", "box"].includes(x.type) && Array.isArray(ctx.inputs[x.repeat]) ? ctx.inputs[x.repeat].map((item) => (typeof item === "object" && item !== null ? drawItem(x, item) : draw(x, String(item)))) : [draw(x), draw(x), draw(x)]);
        const inside = anatomy.filter((x) => x.in === p.part && present(x)).flatMap((x) => (x.repeat ? each(x) : [draw(x, x.type === "text" ? text : undefined)])).join("");
        const fx = s.effect && s.effect !== "none" ? ` fx-${s.effect}` : "";
        const n = ctx.numbered?.get(p.part);
        return `<span class="cmp-box${fx}"${n ? ` data-n="${n.n}" data-depth="${n.depth}"` : ""}${p.surface ? ` data-surface="${p.surface}"` : ""} style="${esc(boxCss(s, cell.ground, ctx.inputs, lines(p.part), p.in ? cell.parts[p.in] : undefined))}">${inside}</span>`;
      }
      // A slot an example fills draws what it places: words as text in the slot's look, and each component on the
      // ground under it, with its own choices, words and fill.
      // A slot that takes no text and that nothing fills draws what the component's first example places there, so a
      // holder is drawn holding something, not saying sample words it never would.
      const sample = p.type === "slot" && !ctx.fill?.[p.part] && !p.accepts?.text ? component.examples?.find((ex) => ex.fill?.[p.part])?.fill : undefined;
      if (sample) ctx = { ...ctx, fill: { ...ctx.fill, [p.part]: sample[p.part] } };
      if (p.type === "slot" && ctx.fill?.[p.part]) {
        const under = typeof cell.parts[p.in]?.fill === "string" && cell.parts[p.in].fill.startsWith("{") ? cell.parts[p.in].fill : cell.ground;
        return ctx.fill[p.part].map((item) => (typeof item === "string" ? `<span class="cmp-text" style="${esc(textCss(s))}">${esc(item)}</span>` : placedItem(item, under))).join("");
      }
      // A slot draws the words an example gives it, as text; what else it may hold is drawn where it is placed.
      if (p.type === "text" || p.type === "slot") {
        // A waving value keeps its underline in the color it would have had.
        const line = s.effect === "wave" ? `;--fx-line:${s.color === "current" ? cssColor(cell.parts[p.in].foreground) : cssColor(s.color)}` : "";
        const cls = s.visible === false ? "cmp-hidden" : `cmp-text${s.effect === "wave" ? " fx-wave-text" : ""}`;
        return `<span class="${cls}"${s.direction === "ltr" ? ' dir="ltr"' : ""} style="${esc(textCss(s) + line)}">${esc(text ?? words(component, p.part, s, ctx))}</span>`;
      }
      if (p.type === "icon") return glyph(ctx.glyph ? { ...s, glyph: ctx.glyph } : s);
      if (p.type === "line") return lineSvg(s, ctx.inputs);
      if (p.type === "component") {
        const held = components.find((x) => x.name === p.component);
        if (!held) return "";
        // What the example gives this held component (an item of its list, or `holds`) adds to its holder's picks.
        const given = ctx.item ?? ctx.holds?.[p.part];
        const picks = { ...Object.fromEntries(held.data.axes.map((ax) => [ax.axis, ax.default])), ...(p.picks ?? {}), ...(s.picks ?? {}), ...(given?.picks ?? {}) };
        const ground = held.data.grounds.includes(cell.ground) ? cell.ground : held.data.grounds[0];
        const heldCell = held.cells.find((x) => !x.condition && x.state === (given?.state ?? s.state ?? null) && x.ground === ground && Object.entries(picks).every(([k, v]) => x.picks[k] === v));
        if (!heldCell) return "";
        const content = s.content ?? p.content;
        const said = text !== undefined ? text : ctx.text?.[p.part] !== undefined ? ctx.text[p.part] : content === undefined ? undefined : content.startsWith("message:") ? fill(component.data.messages?.[content.slice(8)] ?? content.slice(8), ctx.inputs) : fill(content, ctx.inputs);
        // A held component draws with its own sample values, unless the example gives it its own; otherwise the holder
        // gives it only its words.
        const out = given
          ? drawCell(held, heldCell, { inputs: given.inputs ?? held.examples?.[0]?.inputs ?? {}, text: given.text, show: [...(s.show ?? []), ...(given.show ?? [])], holds: given.holds, fill: given.fill, glyph: s.glyph })
          : drawCell(held, heldCell, { inputs: held.examples?.[0]?.inputs ?? {}, override: said, show: s.show, glyph: s.glyph });
        return s.visible === false ? `<span style="visibility:hidden;display:inline-flex">${out}</span>` : out;
      }
      return "";
    };
    return draw(anatomy.find((p) => !p.in));
  }
  const components = data.components ?? [];
  /** A component placed in a slot, drawn from its resolved cell on the ground it lies on, or on its first ground. */
  function placedItem(item, ground) {
    const held = components.find((x) => x.name === item.component);
    if (!held) return "";
    const picks = { ...Object.fromEntries(held.data.axes.map((ax) => [ax.axis, ax.default])), ...(item.picks ?? {}) };
    const on = held.data.grounds.includes(ground) ? ground : held.data.grounds[0];
    const heldCell = held.cells.find((x) => !x.condition && x.state === (item.state ?? null) && x.ground === on && Object.entries(picks).every(([k, v]) => x.picks[k] === v));
    return heldCell ? drawCell(held, heldCell, { inputs: item.inputs ?? {}, show: item.show, text: item.text, fill: item.fill, holds: item.holds }) : "";
  }
  // The gallery's own tables and examples are drawn as the system's Work grid and Work grid tiles at rest, where the
  // system has them, and as a plain grid of the same shape where it does not.
  const gridDef = components.find((x) => x.name === "work-grid");
  const tileDef = components.find((x) => x.name === "work-grid-tile");
  const restOf = (def, picks) => def?.cells.find((x) => !x.condition && x.state === null && x.ground === def.data.grounds[0] && Object.entries(picks).every(([k, v]) => x.picks[k] === v));
  const SURFACE = { "{color-bg}": "ground", "{color-surface}": "card", "{color-surface-2}": "band" };
  // `fills`: the drawings are of a component that fills its width, so the one column is the place's width rather than
  // its widest drawing's, and a paragraph in it wraps there as it would in an app.
  function workGrid(count, inside, { role, label, scope, fills = false }) {
    const cell = restOf(gridDef, { flow: count === "fit" ? "fit" : "fixed" });
    const style = (cell
      ? boxCss(cell.parts.container, cell.ground, { columns: count === "fit" ? 1 : count })
      : `display:inline-grid;min-inline-size:100%;gap:1px;grid-template-columns:${count === "fit" ? "repeat(auto-fill,minmax(192px,1fr))" : `repeat(${count},minmax(max-content,1fr))`}`) + (fills ? ";grid-template-columns:minmax(0,1fr)" : "");
    return `<span class="cmp-grid ${scope}" role="${role}" aria-label="${esc(label)}" style="${esc(style)}">${inside}</span>`;
  }
  const gridRow = (tiles) => `<span role="row" style="display:contents">${tiles.join("")}</span>`;
  /** One tile on a ground: a header's words in mono at the band's size, or a drawing. */
  function tile(inside, ground, role) {
    const cell = restOf(tileDef, { fill: SURFACE[ground] ?? "card", align: "start" });
    const header = role === "columnheader" || role === "rowheader";
    const words = header ? `<span class="cmp-text" dir="ltr" style="${esc(textCss({ ...(cell?.parts.content ?? {}), font: "{font-mono}", flow: "line" }))}">${inside}</span>` : inside;
    const style = cell ? boxCss(cell.parts.container, ground, {}) : `display:flex;flex-direction:column;gap:8px;padding:12px;background-color:${cssColor(ground)}`;
    return `<span role="${role}" style="${esc(style)}">${words}</span>`;
  }
  /** A component defined as data, drawn from its resolved cells: its largest axis down the side and its states across,
   *  or, when it has no states, its next axis across; the rest at their defaults in one table, then each of their other
   *  values in a table of its own, the others still at their defaults. A repeated part's axes (a table's row kinds)
   *  are left to the examples, which choose them per item. */
  function drawn(c) {
    const axes = c.data.axes.filter((ax) => !ax.per);
    const bySize = [...axes].sort((x, y) => Object.keys(y.values).length - Object.keys(x.values).length);
    const rowAxis = bySize[0] ?? null;
    const rowValues = rowAxis ? Object.keys(rowAxis.values) : [c.name];
    // A component with repeated parts is drawn at rest: its states are a row's or a header's, and the whole table drawn
    // again for each made the page too large to serve.
    const repeated = c.data.axes.some((ax) => ax.per);
    const stateNames = repeated ? [] : c.data.states.map((s) => s.state);
    const colAxis = stateNames.length || repeated ? null : bySize[1] ?? null;
    const columns = colAxis
      ? Object.keys(colAxis.values).map((v) => ({ label: v, picks: { [colAxis.axis]: v }, state: null }))
      : [null, ...stateNames].map((s) => ({ label: s ?? message("component.rest"), picks: {}, state: s }));
    const rest = axes.filter((ax) => ax !== rowAxis && ax !== colAxis);
    const rowPick = (v) => (rowAxis ? { [rowAxis.axis]: v } : {});
    // Drawn in every context of a modifier that changes a token the component names, the rest at their defaults.
    const named = new Set((JSON.stringify(c.cells).match(/\{[a-z0-9-]+\}/g) ?? []).map((r) => r.slice(1, -1)));
    const varying = names.filter((m) => [...named].some((n) => base[n] && new Set(modifiers[m].contexts.map((ctx) => S.plain(n, byKey[key(withContext(m, ctx))]))).size > 1));
    const contexts = varying.reduce((acc, m) => acc.flatMap((cb) => modifiers[m].contexts.map((ctx) => ({ ...cb, [m]: ctx }))), [{ ...defaults }]);
    const grounds = c.data.grounds;
    const cellOf = (picks, state, ground = grounds[0]) => c.cells.find((x) => !x.condition && x.state === state && x.ground === ground && Object.entries(picks).every(([k, v]) => x.picks[k] === v));
    const atDefaults = Object.fromEntries(rest.map((ax) => [ax.axis, ax.default]));
    const tableSets = [atDefaults, ...rest.flatMap((ax) => Object.keys(ax.values).filter((v) => v !== ax.default).map((v) => ({ ...atDefaults, [ax.axis]: v })))];
    const cellAt = (tp, v, col, ground) => cellOf({ ...tp, ...rowPick(v), ...col.picks }, col.state, ground);
    const differs = (v, ground) => columns.some((col) => JSON.stringify(cellAt(atDefaults, v, col, ground)?.parts) !== JSON.stringify(cellAt(atDefaults, v, col)?.parts));
    // Every table is one Work grid: the axes' names and values in band tiles, each drawing in a tile on its ground. The
    // context and the choices it is drawn at are a line above it, so nothing is framed twice.
    const corner = `${esc(rowAxis?.axis ?? "")}${colAxis ? ` / ${esc(colAxis.axis)}` : ""}`;
    const matrix = (tp, values, ground, label, scope) => {
      const headRow = gridRow([tile(corner, "{color-surface-2}", "columnheader"), ...columns.map((col) => tile(esc(col.label), "{color-surface-2}", "columnheader"))]);
      const bodyRows = values.map((v) => gridRow([tile(esc(v), "{color-surface-2}", "rowheader"), ...columns.map((col) => { const cell = cellAt(tp, v, col, ground); return tile(cell ? drawCell(c, cell) : "", ground, "cell"); })]));
      return `<div class="cmp-table"><p class="cmp-caption mono">${label}</p><div class="cmp-scroll">${workGrid(columns.length + 1, headRow + bodyRows.join(""), { role: "table", label, scope })}</div></div>`;
    };
    // A component that fills its place takes a whole row for each example, as it would on a screen; the rest share rows.
    const root = c.data.anatomy.find((p) => !p.in)?.part;
    const stretches = c.data.base?.[root]?.width === "fill";
    const tables = contexts
      .map((cb) => {
        const scope = `scope c-${key(cb)}`;
        const where = varying.map((m) => cb[m]).join(" ");
        const caption = (rest) => [where, rest].filter(Boolean).join(" \u00b7 ");
        const inner = tableSets.map((tp) => matrix(tp, rowValues, grounds[0], caption(Object.entries(tp).map(([axis, value]) => t("component.axis", { axis, value })).join(" ")), scope)).join("");
        const onGrounds = grounds
          .slice(1)
          .map((g) => {
            const rows = rowValues.filter((v) => differs(v, g));
            if (!rows.length) return "";
            return matrix(atDefaults, rows, g, caption(t("component.onGround", { ground: g.slice(1, -1), choices: Object.entries(atDefaults).map(([axis, value]) => message("component.axis", { axis, value })).join(", ") || "—" })), scope);
          })
          .join("");
        const examples = (c.examples ?? []).length
          ? `<div class="cmp-table"><p class="cmp-caption mono">${caption(t("component.examples"))}</p>${workGrid(stretches ? 1 : "fit", c.examples.map((ex) => tile(`<span class="cmp-drawing">${drawCell(c, ex, { inputs: ex.inputs ?? {}, show: ex.show, text: ex.text, fill: ex.fill, holds: ex.holds })}</span><span class="cmp-figcaption">${esc(ex.example)}</span>`, ex.ground, "listitem")).join(""), { role: "list", label: t("component.examples"), scope, fills: stretches })}</div>`
          : "";
        return `<div class="cmp-context">${inner}${onGrounds}${examples}</div>`;
      })
      .join("");
    return tables;
  }
  /** One part's look in words: its layout, spacing, size, corners, fill, edge and type, a token by its name. */
  function measures(look = {}) {
    const v = (x) => (x === undefined ? undefined : typeof x === "string" ? (x.startsWith("{") ? x.slice(1, -1) : x) : typeof x === "number" ? String(x) : x.lines !== undefined ? `${x.lines} lines` : x.fraction !== undefined ? pct(x.fraction) : JSON.stringify(x));
    const out = [];
    // A text part's direction is its writing direction, not a layout.
    if (look.direction && look.font === undefined) out.push(look.direction);
    if (look.gap) out.push(`gap ${v(look.gap)}`);
    const pad = (side, axis) => look[`padding-${side}`] ?? look[`padding-${axis}`];
    const [bs, be, is, ie] = [pad("block-start", "block"), pad("block-end", "block"), pad("inline-start", "inline"), pad("inline-end", "inline")];
    if ([bs, be, is, ie].some((x) => x !== undefined)) {
      const [b0, b1, i0, i1] = [bs, be, is, ie].map((x) => v(x ?? 0));
      if ([b0, b1, i0, i1].some((x) => x !== "0")) out.push(b0 === b1 && i0 === i1 ? `padding ${b0} × ${i0}` : `padding ${b0} ${i1} ${b1} ${i0}`);
    }
    if (look.width !== undefined && look.width !== "hug") out.push(`width ${v(look.width)}`);
    if (look.height !== undefined && look.height !== "hug") out.push(`height ${v(look.height)}`);
    if (look["max-height"] !== undefined) out.push(`at most ${v(look["max-height"])}`);
    if (look.scroll && look.scroll !== "none") out.push(`scrolls`);
    if (look.grow) out.push("takes the free space");
    if (look.radius) out.push(`radius ${v(look.radius)}`);
    if (look.fill && look.fill !== "transparent") out.push(`fill ${v(look.fill)}`);
    if (look["border-width"]) out.push(`border ${v(look["border-width"])} ${v(look["border-color"])}`);
    for (const side of ["block-start", "block-end", "inline-start", "inline-end"]) if (look[`border-${side}-width`]) out.push(`${side} edge ${v(look[`border-${side}-width`])} ${v(look["border-color"])}`);
    if (look.size !== undefined) out.push(look.glyph ? `${v(look.glyph)} at ${v(look.size)}` : look.font ? `${v(look.font)} ${v(look.size)}` : `size ${v(look.size)}`);
    if (look.color && !["current", "{color-text}"].includes(look.color)) out.push(v(look.color));
    if (look.case) out.push("capitals");
    return out.join(" · ");
  }
  /** A component on its own page, as the gallery shows one: its name as the screen's title over its words, its first
   *  example large, every example with its name, its anatomy (its boxes numbered on a drawing, every part listed with
   *  its look in words), then every variant and state in every context. */
  function presentation(c, e) {
    const ext = c.file.match(/^extensions\/([^/]+)\//)?.[1];
    const place = ext ? message("component.extension", { name: ext }) : message("component.core");
    const root = c.data.anatomy.find((p) => !p.in)?.part;
    const stretches = c.data.base?.[root]?.width === "fill";
    const examples = c.examples ?? [];
    const draw = (ex, extra = {}) => drawCell(c, ex, { inputs: ex.inputs ?? {}, show: ex.show, text: ex.text, fill: ex.fill, holds: ex.holds, ...extra });
    const first = examples[0] ?? c.cells.find((x) => !x.condition && x.state === null && x.ground === c.data.grounds[0] && c.data.axes.every((ax) => x.picks[ax.axis] === ax.default));
    // Boxes are numbered in anatomy order, an optional one too, so the anatomy drawing shows every part it can.
    const boxes = c.data.anatomy.filter((p) => p.type === "box");
    const depth = (part) => { const p = c.data.anatomy.find((x) => x.part === part); return p?.in ? 1 + depth(p.in) : 0; };
    const numbered = new Map(boxes.map((p, i) => [p.part, { n: i + 1, depth: Math.min(depth(p.part), 5) }]));
    const showAll = c.data.anatomy.filter((p) => p.optional).map((p) => p.part);
    const byBox = (box) => c.data.anatomy.filter((p) => p.in === box && p.type !== "box");
    const partItem = (p, n) =>
      `<li class="show-part${n ? "" : " show-part--inner"}"><span class="show-n mono">${n ?? ""}</span><span><span class="show-part-name">${esc(p.part)}</span>${p.optional ? ` <span class="show-opt mono">${t("component.optional")}</span>` : ""} <span class="show-muted">${esc(p.description ?? "")}</span>${measures(c.data.base?.[p.part]) ? `<span class="show-measure mono">${esc(measures(c.data.base[p.part]))}</span>` : ""}</span></li>`;
    const parts = boxes.map((b) => partItem(b, numbered.get(b.part).n) + byBox(b.part).map((p) => partItem(p)).join("")).join("");
    const grid = examples.length
      ? `<section class="show-section"><h3 class="show-label mono">${t("component.examples")}</h3><ul class="show-examples${stretches ? " show-examples--wide" : ""}">${examples.map((ex) => `<li class="show-example"><p class="show-label mono">${esc(ex.example)}</p><span class="cmp-drawing">${draw(ex)}</span></li>`).join("")}</ul></section>`
      : "";
    const anatomy = first
      ? `<section class="show-section"><h3 class="show-label mono">${t("component.anatomy")}</h3><div class="show-anatomy"><div class="show-anatomy-drawing cmp-drawing">${draw(first, { show: [...new Set([...(first.show ?? []), ...showAll])], numbered })}</div><ol class="show-parts">${parts}</ol></div></section>`
      : "";
    return `<article class="cmp show${stretches ? " show--fills" : ""}" id="component-${esc(e.slug)}"><header class="show-head"><p class="show-label mono">${t("component.eyebrow", { system: data.name, version: data.version, place })}</p><h1 class="show-title">${esc(e.name.charAt(0).toUpperCase() + e.name.slice(1).replace(/-/g, " "))}</h1><div class="show-words">${markdown(e.md, specOptions).html}</div><p class="show-label mono"><a href="${esc(systemFile(c.file))}">${esc(c.file)}</a></p></header>${first ? `<div class="show-hero cmp-drawing">${draw(first)}</div>` : ""}${grid}${anatomy}<section class="show-section"><h3 class="show-label mono">${t("component.every")}</h3><div class="cmp-drawn">${drawn(c)}</div></section></article>`;
  }
  // Every component the specification's Components section names, under its group and in its order: its own words, and
  // its drawing where it is defined as data. A component defined as data that the section does not name comes last.
  const catalogue = componentCatalogue(specText);
  const bySlug = new Map(components.map((c) => [c.name, c]));
  const unnamed = components.filter((c) => !catalogue.some((g) => g.entries.some((e) => e.slug === c.name)));
  if (unnamed.length) catalogue.push({ title: t("section.components"), entries: unnamed.map((c) => ({ name: c.name, slug: c.name, md: c.description })) });
  if (focus) catalogue.splice(0, Infinity, ...catalogue.map((g) => ({ ...g, entries: g.entries.filter((e) => focus.components?.includes(e.slug) && bySlug.has(e.slug)) })).filter((g) => g.entries.length));
  // With `focus.sample`, the page is one component's first example alone (its defaults at rest where it has none), on
  // its ground, light or dark as the reader's setting is: what a gallery tile shows.
  let sample = null;
  if (focus?.sample) {
    const c = bySlug.get(focus.components?.[0]);
    const ex = c?.examples?.[0];
    const cell = ex ?? c?.cells.find((x) => !x.condition && x.state === null && x.ground === c.data.grounds[0] && c.data.axes.every((ax) => x.picks[ax.axis] === ax.default));
    if (cell) sample = { ground: cell.ground, html: drawCell(c, cell, ex ? { inputs: ex.inputs ?? {}, show: ex.show, text: ex.text, fill: ex.fill, holds: ex.holds } : {}) };
  }
  const entry = (e) => {
    const c = bySlug.get(e.slug);
    const status = c
      ? `<p class="cmp-status cmp-status--data">${rich("component.data", { file: `<a href="${esc(systemFile(c.file))}"><code>${esc(c.file)}</code></a>` })}</p>`
      : `<p class="cmp-status">${t("component.prose")}</p>`;
    // One component in focus is the gallery's own screen for it.
    if (c && focus && focus.components?.length === 1) return presentation(c, e);
    return `<article class="cmp" id="component-${esc(e.slug)}"><h4 class="cmp-name">${esc(e.name)}</h4><div class="cmp-words">${markdown(e.md, specOptions).html}${status}</div>${c ? `<div class="cmp-drawn">${drawn(c)}</div>` : ""}</article>`;
  };
  if (catalogue.length) {
    const body = catalogue.map((g) => `<div class="cmp-group"><h3>${esc(g.title)}</h3><div class="cmp-list">${g.entries.map(entry).join("")}</div></div>`).join("");
    sections.push(`<section id="components" aria-labelledby="h-components"><h2 id="h-components">${t("section.components")}</h2>${focus ? "" : `<p class="note">${t("components.intro", { count: components.length })}</p>`}<div class="cmp-groups${focus ? " cmp-groups--focus" : ""}">${body}</div></section>`);
    groups.push({ id: "components" });
  }

  /* -------- the overview: a cover drawn from the palette, then the specification */
  // The tagline is the specification's own first sentence of its Summary. The blocks are the palette at full value on a
  // 56px cell with an 8px gap, cut by size-radius-ctl, as the design-system artifact's cover arranges them.
  const summary = specText.match(/^## Summary\s*\n+(.+)$/m)?.[1] ?? "";
  const tagline = (summary.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? summary).replace(/[*`]/g, "");
  const tagLines = tagline.split(" ").reduce((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${word}`.length <= 52) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
    return lines;
  }, []);
  const BLOCKS = [
    ["ink", 496, 26, 120, 56], ["ink", 624, 26, 56, 120], ["ink", 496, 90, 56, 120], ["ink", 560, 90, 56, 56], ["ink", 560, 154, 120, 56],
    ["bs", 496, 218, 56, 56], ["s2", 560, 218, 120, 56], ["s2", 688, 26, 120, 56], ["ok", 816, 26, 120, 120], ["bs", 688, 90, 56, 56],
    ["warn", 752, 90, 56, 120], ["bad", 688, 154, 56, 120], ["s2", 816, 154, 56, 120], ["bs", 880, 154, 56, 56], ["ink", 880, 218, 56, 56],
  ];
  const tagY = (i) => 272 - (tagLines.length - 1 - i) * 20;
  const cover = `<svg class="cover" viewBox="0 0 960 300" role="img" aria-label="${t("overview.cover", { name: data.name, tagline })}"><rect class="cv-ground" width="960" height="300"/>${BLOCKS.map(([c, x, y, w, h]) => `<rect class="cv-b cv-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`).join("")}<text class="cv-name" x="32" y="${tagY(0) - 30}">${esc(data.name)}</text><text class="cv-tag">${tagLines.map((l, i) => `<tspan x="32" y="${tagY(i)}">${esc(l)}</tspan>`).join("")}</text></svg>`;
  const contents = spec ? `<nav aria-label="${t("spec.contents")}"><ul class="contents">${spec.contents.map((c) => `<li><a href="#${c.id}">${c.html}</a></li>`).join("")}</ul></nav>` : "";
  sections.unshift(`<section id="overview" aria-labelledby="h-overview"><h2 id="h-overview" class="hidden">${t("section.overview")}</h2><div class="sheet">${cover}${spec ? `<div class="spec">${contents}${spec.html}</div>` : ""}</div></section>`);
  groups.unshift({ id: "overview" });

  /* -------- assets: the wordmark from the tokens, and the standalone file */
  const wordmark = (tool) => `<span class="wordmark" dir="ltr"><span class="wm-haze">hazy</span><span class="wm-lua">lua</span><span class="wm-sep">://</span><span class="wm-tool">${esc(tool)}</span></span>`;
  const modeContexts = darkModifier ? modifiers[darkModifier].contexts : [null];
  const marks = modeContexts
    .map((ctx) => `<figure class="mark ${ctx ? `scope c-${key(withContext(darkModifier, ctx))}` : "live"}"${ctx ? ` aria-label="${t("assets.wordmarkIn", { context: ctx })}"` : ""}><span class="mark__title">${wordmark("designs")}</span><span class="mark__meta">${wordmark("designs")}</span>${ctx ? `<figcaption class="mono">${esc(ctx)}</figcaption>` : ""}</figure>`)
    .join("");
  const logoPath = "brand/hazylua-logo.svg";
  const logo = existsSync(join(dir, logoPath)) ? `<figure class="mark"><img src="${esc(systemFile(logoPath))}" alt="${t("assets.logoAlt")}" width="360"><figcaption>${rich("assets.file", { file: `<a href="${esc(systemFile(logoPath))}"><code>${esc(logoPath)}</code></a>` })}</figcaption></figure>` : "";
  sections.push(`<section id="assets" aria-labelledby="h-assets"><h2 id="h-assets">${t("section.assets")}</h2><p class="note">${t("assets.intro")}</p><div class="marks">${marks}${logo}</div></section>`);
  groups.push({ id: "assets" });

  /* -------- files: the definition, as git tracks it */
  let own = [];
  if (!focus) try {
    const prefix = `${repoPath(dir)}/`;
    own = git(["ls-files", "-z", "--", repoPath(dir)]).split("\0").filter(Boolean).map((f) => f.slice(prefix.length));
  } catch {}
  if (own.length) {
    sections.push(`<section id="files" aria-labelledby="h-files"><h2 id="h-files">${t("section.files")}</h2><p class="note">${t("files.intro")}</p><ul class="files mono">${own.map((f) => `<li><a href="${esc(systemFile(f))}">${esc(f)}</a></li>`).join("")}</ul></section>`);
    groups.push({ id: "files" });
  }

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
.band{background:var(--color-surface,Canvas);border-block-end:1px solid var(--color-border,GrayText);padding:8px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
.band__id{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.band__divider{inline-size:1px;block-size:16px;background:var(--color-border-strong,GrayText)}
.band h1{font-size:var(--size-type-body,.875rem);font-weight:600}
.band__check{display:grid;gap:4px}
.chip{display:inline-flex;align-items:center;block-size:20px;padding-inline:8px;border-radius:999px;background:var(--color-surface-2,ButtonFace);font-size:var(--size-type-meta,.75rem);font-weight:600}
.wordmark{font-family:var(--font-brand,system-ui,sans-serif);font-weight:500;letter-spacing:-.03em;font-size:var(--size-type-title,1.125rem);white-space:nowrap;unicode-bidi:isolate}
.wm-haze,.wm-sep{color:var(--color-brand-haze,GrayText)}
.wm-sep{letter-spacing:-.02em}
.wm-lua{color:var(--color-accent,CanvasText)}
.wm-tool{color:var(--color-text,CanvasText)}
.modifiers{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:4px 16px}
.shell{display:grid;grid-template-columns:minmax(0,1fr)}
.side{padding:12px 16px 0;display:grid;gap:12px;min-inline-size:0}
.side ul:first-child{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:2px 4px}
.side a{display:block;padding:6px 12px 6px 8px;border-inline-start:var(--size-rail,3px) solid transparent;color:var(--color-text,CanvasText);font-weight:600;text-decoration:none;white-space:nowrap;line-height:1}
.side a:hover{background:var(--color-surface-2,ButtonFace)}
.side .modifiers{font-size:var(--size-type-meta,.75rem)}
@media (min-width:64rem){.shell{grid-template-columns:240px minmax(0,1fr)}.side{position:sticky;inset-block-start:45px;align-self:start;max-block-size:calc(100vh - 45px);overflow:auto;padding:24px 0 24px 16px}.side ul:first-child{flex-direction:column}.side .modifiers{flex-direction:column;padding-inline-start:11px}}
.hidden{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.sheet{inline-size:100%;max-inline-size:860px;margin-inline:auto;background:var(--color-surface,Canvas);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px);overflow:hidden}
.sheet .spec{padding:24px 16px;max-inline-size:none}
@media (min-width:40rem){.sheet .spec{padding:32px 40px}}
.cover{display:block;inline-size:100%;block-size:auto;border-block-end:1px solid var(--color-border,GrayText)}
.cv-ground{fill:var(--color-bg,Canvas)}
.cv-b{rx:var(--size-radius-ctl,4px)}
.cv-ink{fill:var(--color-text,CanvasText)}
.cv-s2{fill:var(--color-surface-2,ButtonFace)}
.cv-bs{fill:var(--color-border-strong,GrayText)}
.cv-ok{fill:var(--color-success,GrayText)}
.cv-warn{fill:var(--color-warning,GrayText)}
.cv-bad{fill:var(--color-danger,GrayText)}
.cv-name{font-family:var(--font-sans,system-ui,sans-serif);font-size:120px;font-weight:600;letter-spacing:-.03em;fill:var(--color-text,CanvasText)}
.cv-tag{font-family:var(--font-sans,system-ui,sans-serif);font-size:14px;fill:var(--color-text-muted,GrayText)}
.marks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}
.mark{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;align-content:start;min-inline-size:0;padding:16px;background:var(--color-bg,Canvas);color:var(--color-text,CanvasText);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px)}
.mark__meta .wordmark{font-size:var(--size-type-meta,.75rem)}
.mark img{max-inline-size:100%;block-size:auto}
.mark figcaption{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText)}
.files{list-style:none;padding:0;display:grid;gap:4px}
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
main{min-inline-size:0;max-inline-size:1240px;padding:24px 16px 48px;display:grid;gap:32px}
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
/* Rows of labelled values share columns: the label column is as wide as the longest label, so every input starts on one
   edge and every unit on another, whatever each label's length. */
.adjust--rows{display:grid;grid-template-columns:max-content max-content max-content;justify-content:start;align-items:center;gap:6px 0}
.adjust--rows .adjust__legend{grid-column:1/-1}
.adjust--rows .num{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:center;column-gap:6px}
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
/* The pairs share columns: every sample, name and ratio starts on one edge; ratios, being numbers, end on one. */
.pairs{list-style:none;padding:0;display:grid;grid-template-columns:72px minmax(0,1fr) max-content;gap:4px 8px}
.pair{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:center;row-gap:2px;font-size:var(--size-type-small,.8125rem)}
.pair__ratio{text-align:end}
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
.dialog__label{font-size:var(--size-type-small,.8125rem);font-weight:600;margin-block-end:-8px}
.commit__warn{border-inline-start:var(--size-rail,3px) solid var(--color-warning,CanvasText);padding-inline-start:8px}
#commit-problems:empty{display:none}
footer{max-inline-size:1240px;margin-inline:auto;padding:0 16px 32px;font-size:var(--size-type-small,.8125rem)}
.cmp-group{display:grid;gap:8px}
.cmp-group h3{font-size:var(--size-type-prose,1rem);font-weight:600}
/* Components share columns across every group: every name on one edge, every description on another. */
.cmp-groups{display:grid;grid-template-columns:minmax(0,1fr);gap:16px 0}
.cmp-group{grid-column:1/-1;grid-template-columns:subgrid}
.cmp-group h3{grid-column:1/-1}
.cmp-list{display:grid;grid-column:1/-1;grid-template-columns:subgrid;background:var(--color-surface,Canvas);border:1px solid var(--color-border,GrayText);border-radius:var(--size-radius-card,4px)}
.cmp{display:grid;grid-column:1/-1;grid-template-columns:subgrid;gap:8px 16px;padding:12px;border-block-end:1px solid var(--color-border,GrayText);min-inline-size:0}
.cmp:last-child{border-block-end:0}
.cmp-name{font-size:var(--size-type-body,.875rem);font-weight:600}
.cmp-words{display:grid;gap:8px;font-size:var(--size-type-small,.8125rem);max-inline-size:80ch;min-inline-size:0}
.cmp-words ul{display:grid;gap:4px}
.cmp-status{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText)}
.cmp-status--data{color:var(--color-text,CanvasText);font-weight:600}
.cmp-drawn{grid-column:1/-1;display:grid;gap:12px;min-inline-size:0;contain:inline-size}
@media (min-width:40rem){.cmp-groups{grid-template-columns:max-content minmax(0,1fr)}}
.cmp-context{display:grid;gap:16px;min-inline-size:0;grid-template-columns:minmax(0,1fr)}
.cmp-table{display:grid;gap:8px;min-inline-size:0}
.cmp-caption{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText)}
.cmp-scroll{overflow-x:auto;max-inline-size:100%}
/* A drawing in a tile has no definite height to fill, so a part that fills takes its content's height. */
.cmp-drawing{display:flex;flex-direction:column;align-items:flex-start;align-self:stretch;min-inline-size:0}
.cmp-figcaption{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText);line-height:1}
.cmp-groups--focus .cmp-list{background:none;border:0}
.cmp-groups--focus .cmp{padding:0}
/* A component's own screen: a mono label over a serif title, its words, its first example large, then sections. */
.cmp-groups--focus:has(.show) .cmp-group>h3,#components:has(.show)>h2{display:none}
.show{display:flex;flex-direction:column;gap:32px;grid-template-columns:none}
.show-head{display:flex;flex-direction:column;gap:8px}
.show .show-label,.show-label{margin:0;font-family:var(--font-mono,ui-monospace,monospace);font-size:var(--size-type-meta,.75rem);line-height:1.4;letter-spacing:.06em;text-transform:uppercase;color:var(--color-text-muted,GrayText);font-weight:400}
.show-label a{color:inherit}
.show-title{margin:0;font-family:var(--font-display,Georgia,serif);font-size:var(--size-type-display,2.5rem);line-height:var(--line-height-type-display,1.2);letter-spacing:calc(var(--tracking-type-display,0) * 1em);font-weight:400;color:var(--color-text,CanvasText)}
.show-words{display:grid;gap:8px;max-inline-size:72ch;font-size:var(--size-type-body,.875rem);color:var(--color-text-muted,GrayText)}
.show-section{display:flex;flex-direction:column;gap:12px;min-inline-size:0}
.show-examples{list-style:none;margin:0;padding:0;display:grid;gap:24px;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))}
.show-examples--wide{grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))}
.show-example{display:flex;flex-direction:column;gap:8px;min-inline-size:0}
.show--fills .show-hero,.show--fills .show-example .cmp-drawing,.show--fills .show-anatomy-drawing{align-items:stretch}
.show-anatomy{display:grid;gap:24px 48px;grid-template-columns:minmax(0,1fr)}
@media (min-width:56rem){.show-anatomy{grid-template-columns:minmax(0,3fr) minmax(0,2fr);align-items:start}}
.show-anatomy [data-n]{outline:1px dashed var(--color-border-strong,GrayText);outline-offset:-1px}
.show-anatomy-drawing{padding:20px}
/* A still drawing: nothing clips, so each box's number sits just outside its corner, nested ones stepped inward. */
.show-anatomy [data-n]{overflow:visible!important}
.show-anatomy [data-depth="1"]{--d:1}.show-anatomy [data-depth="2"]{--d:2}.show-anatomy [data-depth="3"]{--d:3}.show-anatomy [data-depth="4"]{--d:4}.show-anatomy [data-depth="5"]{--d:5}
.show-anatomy [data-n]::before{content:attr(data-n);position:absolute;inset-block-start:-8px;inset-inline-start:calc(var(--d,0) * 18px - 8px);z-index:1;min-inline-size:16px;block-size:16px;padding-inline:3px;box-sizing:border-box;border-radius:8px;background:var(--color-border-strong,GrayText);color:var(--color-surface,Canvas);font:var(--size-type-meta,.75rem)/16px var(--font-mono,ui-monospace,monospace);text-align:center}
.show-parts{list-style:none;margin:0;padding:0;display:grid;gap:10px;font-size:var(--size-type-small,.8125rem);line-height:1.45}
.show-part{display:grid;grid-template-columns:24px minmax(0,1fr);gap:8px}
.show-part--inner{padding-inline-start:16px}
.show-n{color:var(--color-text-muted,GrayText)}
.show-part-name{color:var(--color-text,CanvasText)}
.show-muted{color:var(--color-text-muted,GrayText)}
.show-opt{font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText);text-transform:uppercase;letter-spacing:.06em}
.show-measure{display:block;margin-block-start:2px;font-size:var(--size-type-meta,.75rem);color:var(--color-text-muted,GrayText)}
body.sample{min-block-size:100vh;box-sizing:border-box;padding:16px;display:flex;align-items:center;justify-content:center;overflow:hidden}
${ROOM_CSS}.cmp-icon{flex:none;display:block}[dir=rtl] .cmp-icon--mirror{transform:scaleX(-1)}
.cmp-line{flex:none}
.fx-pulse{animation:fx-pulse var(--fx-duration,2.4s) ease-out infinite}
@keyframes fx-pulse{from{box-shadow:0 0 0 0 var(--fx-color)}to{box-shadow:0 0 0 var(--fx-spread,6px) transparent}}
.fx-spin{animation:fx-spin 1s linear infinite}
@keyframes fx-spin{to{transform:rotate(1turn)}}
.fx-glow{box-shadow:0 0 0 1px color-mix(in srgb,var(--fx-color) 50%,transparent),0 0 2px 1px color-mix(in srgb,var(--fx-color) 30%,transparent)}
.cmp-hidden{position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.fx-wave{border-color:transparent!important;background:linear-gradient(var(--fx-fill),var(--fx-fill)) padding-box,linear-gradient(90deg,var(--color-border-strong) 30%,var(--color-accent) 50%,var(--color-border-strong) 70%) 0 0/300% 100% border-box!important;animation:fx-wave 2s linear infinite}
.fx-wave-text{color:transparent!important;background:linear-gradient(90deg,var(--color-text-muted) 30%,var(--color-text) 50%,var(--color-text-muted) 70%) 0 0/300% 100%;-webkit-background-clip:text;background-clip:text;text-decoration-color:var(--fx-line,currentColor);animation:fx-wave-text 2s linear infinite}
@keyframes fx-wave{from{background-position:0 0,100% 0}to{background-position:0 0,0 0}}
@keyframes fx-wave-text{from{background-position:100% 0}to{background-position:0 0}}
@media (prefers-reduced-motion:reduce){.dot{transition-duration:1ms!important}.fx-wave,.fx-wave-text,.fx-pulse,.fx-spin{animation:none}}
${examples.css ?? ""}
`;

  /* -------- the document */
  if (focus) {
    const drawn = sections.filter((_, i) => !["overview", "assets", "files"].includes(groups[i].id));
    const html = `<!doctype html>
<html lang="${LOCALE}" dir="${DIRECTION}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t("page.title", { name: data.name, version: data.version })}</title>
<style>${style}</style>
</head>
<body${sample ? ` class="sample" style="background:${esc(cssColor(sample.ground))}"` : ""}>
${sample ? sample.html : `<main>\n${drawn.join("\n")}\n</main>`}
</body>
</html>
`;
    return { html, out, name: data.name, version: data.version, tokens: tokenNames.length, examples: tokenNames.filter(ruleFor).length, problems: problems.length };
  }
  const nav = groups.map((g) => ({ id: g.id, html: t(`section.${g.id}`) }));
  const pageData = { name: data.name, version: data.version, locale: LOCALE, pending: served ? changedFiles(dir).length : 0, messages, combos, byKey, meta, contrast: Object.fromEntries(contrast.map(([c, pairs]) => [c, pairs.map((p) => ({ of: p.of, min: p.min }))])) };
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
<div class="band__id">${wordmark("designs")}<span class="band__divider" aria-hidden="true"></span><h1>${t("page.heading", { name: data.name })}</h1><span class="chip mono">${esc(data.version)}</span></div>
<div class="band__check">${verdict}</div>
</header>
<div class="adjustbar" role="group" aria-label="${t("adjust.bar")}">
<output id="adjust-changed">${t("adjust.none")}</output>
<output id="adjust-low"></output>
<output id="adjust-result"></output>
<span class="adjustbar__actions">${served ? `<button type="button" id="adjust-save" class="primary" disabled>${t("adjust.save")}</button><button type="button" id="adjust-commit" disabled>${t("adjust.commit")}</button>` : ""}<button type="button" id="adjust-show" disabled>${t("adjust.show")}</button><button type="button" id="adjust-reset" disabled>${t("adjust.reset")}</button></span>
</div>
<div class="shell">
<nav class="side" aria-label="${t("nav.label")}"><ul>${nav.map((n) => `<li><a href="#${n.id}">${n.html}</a></li>`).join("")}</ul><ul class="modifiers muted">${names.map((m) => `<li class="mono">${t("modifier.contexts", { modifier: m, contexts: listFormat.format(modifiers[m].contexts) })}</li>`).join("")}</ul></nav>
<main>
${sections.join("\n")}
</main>
</div>
<footer><p class="muted">${t("page.built")}</p></footer>
<dialog id="adjust-dialog" aria-labelledby="adjust-dialog-title">
<h2 id="adjust-dialog-title">${t("adjust.dialog.title")}</h2>
<p>${t(served ? "adjust.dialog.noteServed" : "adjust.dialog.note")}</p>
<textarea id="adjust-json" class="mono" rows="14" readonly spellcheck="false" aria-label="${t("adjust.dialog.json")}"></textarea>
<div class="dialog__actions"><output id="adjust-copied"></output><button type="button" id="adjust-copy">${t("adjust.copy")}</button><form method="dialog"><button>${t("adjust.close")}</button></form></div>
</dialog>
${served ? `<dialog id="commit-dialog" aria-labelledby="commit-dialog-title">
<h2 id="commit-dialog-title">${t("commit.dialog.title")}</h2>
<p>${t("commit.dialog.note")}</p>
<h3 class="dialog__label">${t("commit.files")}</h3>
<ul id="commit-files" class="mono"></ul>
<p id="commit-none" class="muted" hidden>${t("commit.none")}</p>
<p id="commit-release" class="commit__warn" hidden>${t("commit.release")}</p>
<p id="commit-blocked" class="verdict verdict--bad" hidden></p>
<ul id="commit-problems" class="findings"></ul>
<label class="dialog__label" for="commit-message">${t("commit.message")}</label>
<textarea id="commit-message" class="mono" rows="4"></textarea>
<div class="dialog__actions"><output id="commit-result"></output><form method="dialog"><button>${t("commit.cancel")}</button></form><button type="button" id="commit-confirm" class="primary">${t("commit.confirm")}</button></div>
</dialog>` : ""}
<script type="application/json" id="preview-data">${JSON.stringify(pageData).replace(/</g, "\\u003c")}</script>
<script>(${client})((${shared})(), JSON.parse(document.getElementById("preview-data").textContent));</script>
</body>
</html>
`;
  return { html, out, name: data.name, version: data.version, tokens: tokenNames.length, examples: tokenNames.filter(ruleFor).length, problems: problems.length };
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
  // A system with a resolver keeps resolved interfaces beside its examples; they follow the values, so write them again.
  if (existsSync(join(dir, "tools", "resolve.mjs"))) spawnSync(process.execPath, [join(dir, "tools", "resolve.mjs"), "--write"], { encoding: "utf8" });
  writeImplementations(dir);
  return body.changes.length;
}

/**
 * Writes again each implementation a system keeps in impl/<platform>/, with that implementation's own
 * tools/generate.mjs: its files follow the definition as the resolved interfaces do, and the check fails while one is
 * stale.
 */
function writeImplementations(dir) {
  const impl = join(dir, "impl");
  if (!existsSync(impl)) return;
  for (const d of readdirSync(impl, { withFileTypes: true })) {
    const generator = join(impl, d.name, "tools", "generate.mjs");
    if (d.isDirectory() && existsSync(generator)) spawnSync(process.execPath, [generator, "--write"], { encoding: "utf8" });
  }
}

/* ---------------------------------------------------------------- committing */
// Commit takes the system's tracked files that differ from HEAD, as they are on disk, and only while the check passes.
// It runs git's own hooks, and never pushes.
const repoPath = (p) => relative(repo, p).split("\\").join("/");
function git(args, input) {
  const run = spawnSync("git", args, { cwd: repo, encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024 });
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error((run.stderr || run.stdout).trim() || `git ${args[0]} failed`);
  return run.stdout;
}

/** The system's tracked files that differ from HEAD, staged or not, as paths from the repository's root. */
function changedFiles(dir) {
  const entries = git(["status", "--porcelain=v1", "-z", "--untracked-files=no", "--", repoPath(dir)]).split("\0");
  const files = [];
  for (let i = 0; i < entries.length; i++) {
    if (!entries[i]) continue;
    files.push(entries[i].slice(3));
    if (/^[RC]/.test(entries[i])) files.push(entries[++i]); // a rename or copy also names its source
  }
  return [...new Set(files)].sort();
}

/** What a commit would take: the files, the tokens whose values changed in them, and the check's verdict. */
function commitStatus(dir) {
  const files = changedFiles(dir);
  const tokens = new Set();
  const parse = (read) => {
    try {
      return JSON.parse(read());
    } catch {
      return {};
    }
  };
  for (const f of files.filter((f) => f.endsWith(".json"))) {
    const now = parse(() => readFileSync(join(repo, f), "utf8"));
    const before = parse(() => git(["show", `HEAD:${f}`]));
    for (const name of new Set([...Object.keys(now), ...Object.keys(before)])) if (!name.startsWith("$") && JSON.stringify(now[name]?.$value) !== JSON.stringify(before[name]?.$value)) tokens.add(name);
  }
  const data = resolveSystem(dir);
  return {
    files,
    tokens: [...tokens],
    problems: data.results.flatMap((r) => r.fails.map((f) => `${r.name}: ${f}`)),
    releaseUnchanged: tokens.size > 0 && !files.includes(repoPath(join(dir, "VERSION"))),
    branch: git(["branch", "--show-current"]).trim(),
  };
}

function commitChanges(dir, body) {
  const text = typeof body?.message === "string" ? body.message.trim() : "";
  if (!text || text.length > 10_000 || text.includes("\0")) throw new Error("write a message");
  const status = commitStatus(dir);
  if (!status.files.length) throw new Error("nothing to commit");
  if (!Array.isArray(body.files) || JSON.stringify([...body.files].sort()) !== JSON.stringify(status.files)) throw new Error("the files changed since the dialog opened: open it again");
  if (status.problems.length) throw new Error(`the check reports ${status.problems.length} problem(s)`);
  git(["commit", "--only", "--cleanup=strip", "-F", "-", "--", ...status.files], text + "\n");
  return { commit: git(["rev-parse", "--short", "HEAD"]).trim(), branch: status.branch };
}

/* ---------------------------------------------------------------- the repository's files */
// Served at /~/<path>, so the specification's links open: only files git tracks, markdown drawn as a page, every
// other file as text, a folder as a list of what it holds. The path is looked up, never joined from what was asked.
const FILE_CSS = ":root{color-scheme:light dark}body{margin:0;background:Canvas;color:CanvasText;font:15px/1.5 system-ui,sans-serif}main{max-inline-size:80ch;margin-inline:auto;padding:24px 16px;display:grid;gap:12px}h1,h2,h3,h4,h5,h6,p,ul,ol{margin:0}h1{font:600 .8125rem/1.4 ui-monospace,monospace;color:GrayText;direction:ltr;unicode-bidi:isolate}h3{margin-block-start:12px}code{font-family:ui-monospace,monospace;font-size:.875em;direction:ltr;unicode-bidi:isolate}a{color:LinkText}.scroll{overflow-x:auto}table{border-collapse:collapse}th,td{border:1px solid GrayText;padding:4px 8px;text-align:start;vertical-align:top}";
const filePage = (title, body) => `<!doctype html>\n<html lang="${LOCALE}" dir="${DIRECTION}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${FILE_CSS}</style></head><body><main><h1>${esc(title)}</h1>${body}</main></body></html>\n`;
/** { status, type, body } or { redirect } for a path under /~/. */
function repoFile(path) {
  const tracked = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  const clean = path.replace(/\/+$/, "");
  if (tracked.includes(clean)) {
    const text = readFileSync(join(repo, ...clean.split("/")), "utf8");
    if (clean.endsWith(".svg")) return { status: 200, type: "image/svg+xml; charset=utf-8", body: text };
    if (!clean.endsWith(".md")) return { status: 200, type: "text/plain; charset=utf-8", body: text };
    return { status: 200, type: "text/html; charset=utf-8", body: filePage(clean, markdown(text, { tokenNames: new Set(), linkBase: "" }).html) };
  }
  const prefix = clean ? clean + "/" : "";
  const inside = tracked.filter((f) => f.startsWith(prefix));
  if (!inside.length) return { status: 404, type: "text/plain; charset=utf-8", body: "Not found" };
  if (clean && !path.endsWith("/")) return { redirect: `${clean.split("/").pop()}/` };
  return { status: 200, type: "text/html; charset=utf-8", body: folderPage(prefix, inside) };
}

/** A folder as a list of what it holds. In a static site a markdown file is its page, `<name>.md.html`. */
function folderPage(prefix, inside, page = (n) => n) {
  const names = [...new Set(inside.map((f) => f.slice(prefix.length).replace(/\/.*$/, "/")))].sort();
  const { message } = S.messenger(MESSAGES, LOCALE);
  return filePage(message("file.folder", { path: prefix || "/" }), `<ul>${names.map((n) => `<li><a href="${esc(encodeURI(page(n)))}"><code>${esc(n)}</code></a></li>`).join("")}</ul>`);
}

/* ---------------------------------------------------------------- a static site */
// The same pages as the server, written to a folder any static host can serve. The page of each system is at
// <system>/; the repository's tracked files at ~/<path>, as the server has them, except that a markdown file is only
// its page, <path>.html, and links into the repository are written to match. The folder is emptied first, but only a
// folder this command made, which it marks.
const SITE_MARK = ".preview-site";
async function buildSite(dirs, outDir) {
  if (existsSync(outDir) && readdirSync(outDir).length && !existsSync(join(outDir, SITE_MARK))) throw new Error(`${outDir} is not empty and was not made by --site: choose another folder`);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, SITE_MARK), "Made by node tools/preview.mjs --site. Emptied and written again on every run.\n");
  const tracked = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  const files = new Set(tracked);
  const isFolder = (p) => p === "" || tracked.some((f) => f.startsWith(p + "/"));
  /** A link written in a markdown file in `from`, as the site has it. */
  const link = (from) => (h) => {
    const [path, hash] = h.split("#");
    const target = posix.normalize(posix.join(from, path)).replace(/\/$/, "").replace(/^\.$/, "");
    const tail = hash === undefined ? "" : `#${hash}`;
    if (files.has(target) && target.endsWith(".md")) return `${path}.html${tail}`;
    if (isFolder(target) && !path.endsWith("/")) return `${path}/${tail}`;
    return h;
  };
  const write = (path, body) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
  };
  const pages = [];
  for (const dir of dirs) {
    const page = await render(dir, { site: { link } });
    write(join(outDir, basename(dir), "index.html"), page.html);
    pages.push({ system: basename(dir), ...page });
  }
  for (const f of tracked) {
    const to = join(outDir, "~", ...f.split("/"));
    // A markdown file is only its page: a raw copy beside it would shadow the page on hosts that serve `x.html` at `x`.
    if (f.endsWith(".md")) {
      write(`${to}.html`, filePage(f, markdown(readFileSync(join(repo, ...f.split("/")), "utf8"), { tokenNames: new Set(), linkBase: "", link: link(posix.dirname(f) === "." ? "" : posix.dirname(f)) }).html));
      continue;
    }
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(repo, ...f.split("/")), to);
  }
  const folders = new Set(["", ...tracked.flatMap((f) => f.split("/").slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join("/")))]);
  for (const folder of folders) {
    const prefix = folder ? folder + "/" : "";
    write(join(outDir, "~", ...folder.split("/").filter(Boolean), "index.html"), folderPage(prefix, tracked.filter((f) => f.startsWith(prefix)), (n) => (files.has(prefix + n) && n.endsWith(".md") ? `${n}.html` : n)));
  }
  const { message } = S.messenger(MESSAGES, LOCALE);
  const list = pages.map((p) => `<li><a href="${esc(p.system)}/">${esc(message("site.system", { name: p.name, version: p.version }))}</a></li>`).join("");
  write(join(outDir, "index.html"), filePage(message("site.title"), `<p>${esc(message("site.intro"))}</p><ul>${list}</ul><p><a href="~/">${esc(message("site.files"))}</a></p>`));
  return pages;
}

/* ---------------------------------------------------------------- serving */
// Local only: it listens on 127.0.0.1, builds each page when it is asked for, and accepts a save or a commit only from
// its own page.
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
      if (url.pathname.startsWith("/~/") && req.method === "GET") {
        let path;
        try {
          path = decodeURIComponent(url.pathname.slice(3));
        } catch {
          return send(res, 400, "text/plain; charset=utf-8", "Bad path");
        }
        const file = repoFile(path);
        if (file.redirect) {
          res.writeHead(302, { location: file.redirect });
          return res.end();
        }
        res.setHeader("content-security-policy", "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'");
        return send(res, file.status, file.type, file.body);
      }
      const [, system, rest] = url.pathname.match(/^\/([\w-]+)\/(save|status|commit)?$/) ?? [];
      if (url.pathname === "/") {
        res.writeHead(302, { location: `/${[...bySystem.keys()][0]}/` });
        return res.end();
      }
      const dir = bySystem.get(system);
      if (!dir) return send(res, 404, "text/plain; charset=utf-8", "Not found");
      if (!rest && req.method === "GET") return send(res, 200, "text/html; charset=utf-8", (await render(dir, { served: true })).html);
      if (rest === "status" && req.method === "GET") return json(res, 200, commitStatus(dir));
      if (rest && rest !== "status" && req.method === "POST") {
        const host = `http://${req.headers.host}`;
        if (req.headers.origin !== host || !String(req.headers["content-type"]).startsWith("application/json")) return json(res, 403, { error: `only this page can ${rest}` });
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
          if (rest === "commit") {
            const done = commitChanges(dir, body);
            console.log(`committed ${done.commit} on ${done.branch} in ${repoPath(dir)}`);
            return json(res, 200, done);
          }
          const saved = saveChanges(dir, body);
          console.log(`saved ${saved} value(s) in ${repoPath(dir)}`);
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
// Imported (by the HTML adapter and other tools), it only lends what it defines; run, it builds, serves or writes a site.
export { ROOM_CSS, S, shared, LOCALE, DIRECTION, esc, repo, repoPath, resolveSystem, render, saveChanges, writeImplementations, commitStatus, commitChanges, boxCss, textCss, glyph, cssColor };
const main = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (main) {
  const args = process.argv.slice(2);
  const serving = args.includes("--serve");
  const portAt = args.indexOf("--port");
  const port = portAt >= 0 ? Number(args[portAt + 1]) : 5310;
  const siteAt = args.indexOf("--site");
  const siteDir = siteAt >= 0 ? resolve(args[siteAt + 1] ?? "") : null;
  if (siteAt >= 0 && !args[siteAt + 1]) throw new Error("--site needs a folder");
  const asked = args.filter((a, i) => !a.startsWith("--") && !["--port", "--site"].includes(args[i - 1]));
  const systemsDir = join(repo, "systems");
  const dirs = asked.length ? asked.map((a) => resolve(a)) : readdirSync(systemsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(systemsDir, d.name, "tokens.resolver.json"))).map((d) => join(systemsDir, d.name));
  if (serving) serve(dirs, port);
  else if (siteDir) {
    const pages = await buildSite(dirs, siteDir);
    for (const p of pages) console.log(`${p.system}/index.html  ${p.tokens} tokens, ${p.examples} with an example${p.problems ? `, ${p.problems} check problem(s) shown on the page` : ""}`);
    console.log(`site written to ${siteDir}`);
    process.exit(pages.some((p) => p.problems) ? 1 : 0);
  } else {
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
}
