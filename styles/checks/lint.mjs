// Source lint for /styles: the mechanical rules of AGENTS.md and STYLES.md that a pattern can find.
//   physical-utility  no physical Tailwind utilities (ml-, pr-, left-, text-right, border-l, rounded-r, scroll-ml, float-left…)
//   physical-css      no physical CSS properties (margin-left, padding-right, left:, text-align: right, border-left…)
//   unicode-icon      no Unicode character used as an icon (arrows, triangles, check marks, crosses, bullets, stars, warnings)
//   bw-color          no white or black color utilities (bg-white, text-black, bg-white/70…): colors come from tokens
//   hex-color         no hard-coded hex colors in .jsx
//   tone-name         tones are neutral | accent | success | warning | danger; glow is one of them or empty, never a boolean
//   scrollbar         nothing sets scrollbar-width or scrollbar-color: the one scrollbar in components.css is used everywhere
// Escape a justified exception on its line with `check-ignore: <rule> <reason>` in a comment.
// Usage: node styles/checks/lint.mjs [styles-folder]
import { TONES } from "../common/tones.js";
import { cli, failure, ignores, lineIndex, read, scanJs, stripComments, stylesRoot, walk } from "./lib.mjs";

export { TONES };

// A class token after its variants (`md:`, `rtl:`, `hover:`…), an important mark and a negative sign are removed.
const PHYSICAL_UTILITY = new RegExp(
  "^(?:" +
    [
      "(?:m|p|scroll-m|scroll-p)[lr]-\\S+", // ml-2, pr-4, scroll-ml-1
      "(?:left|right)-\\S+", // left-0, right-1/2
      "(?:text|float|clear)-(?:left|right)", // text-right, float-left
      "border-[lr](?:-\\S+)?", // border-l, border-r-2
      "rounded-(?:[lr]|[tb][lr])(?:-\\S+)?", // rounded-l-md, rounded-tr
    ].join("|") +
    ")$",
);
const BW_COLOR = /^(?:bg|text|border(?:-[xytbslre])?|ring(?:-offset)?|outline|divide|fill|stroke|from|via|to|shadow|inset-shadow|drop-shadow|decoration|caret|accent|placeholder)-(?:white|black)(?:\/\S+)?$/;
const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;
// Arrows, geometric shapes (triangles, squares, circles), dingbats (check marks, crosses, stars), misc symbols (warning),
// bullets, the multiplication sign and emoji. The middle dot (separator) and the ellipsis are punctuation and are allowed.
const ICON = /[←-⇿•‣⁃←-⇿⌀-⏿■-◿☀-➿⤀-⥿⬀-⯿×\u{1F300}-\u{1FAFF}]/gu;
const PHYSICAL_CSS = [
  /(?<![\w-])(?:margin|padding|scroll-margin|scroll-padding)-(?:left|right)\s*:/g,
  /(?<![\w-])border-(?:left|right)(?:-[\w-]+)?\s*:/g,
  /(?<![\w-])border-(?:top|bottom)-(?:left|right)-radius\s*:/g,
  /(?<![\w-])(?:left|right)\s*:(?!:)/g,
  /(?<![\w-])(?:text-align|float|clear)\s*:\s*(?:left|right)\b/g,
];
// scrollbar-gutter is allowed: it reserves room and styles nothing.
const SCROLLBAR_CSS = /(?<![\w-])scrollbar-(?:width|color)\s*:/g;
const SCROLLBAR_STYLE_PROP = /\bscrollbar(?:Width|Color)\s*:/g;
const PHYSICAL_STYLE_PROP = /\b(?:margin|padding|scrollMargin|scrollPadding|border)(?:Left|Right)\w*\s*:|\b(?:textAlign|float|clear)\s*:\s*["'](?:left|right)["']|[{,]\s*(?:left|right)\s*:/g;

const classTokens = (value) => value.split(/\s+/).filter(Boolean);
const bareUtility = (token) => token.split(":").pop().replace(/^!/, "").replace(/^-/, "");

export function check(root = stylesRoot()) {
  const out = [];
  for (const file of walk(root, [".jsx", ".js", ".mjs", ".html", ".css"])) {
    if (/[\\/]checks[\\/]/.test(file)) continue; // the checks name the patterns they look for
    const src = read(file);
    const at = lineIndex(src);
    const { ignored, bare } = ignores(src);
    const report = (offset, rule, message) => {
      const line = at(offset);
      if (!ignored(line, rule)) out.push(failure(root, file, line, rule, message));
    };
    for (const b of bare) out.push(failure(root, file, b.line, b.rule, "check-ignore needs a reason after the rule name"));
    const isJs = /\.(jsx|js|mjs)$/.test(file);
    const isCatalog = /[\\/]i18n[\\/]messages\.js$/.test(file);

    if (isJs) {
      const { code, strings } = scanJs(src);
      for (const m of code.matchAll(ICON)) report(m.index, "unicode-icon", `"${m[0]}" (U+${m[0].codePointAt(0).toString(16).toUpperCase()}) used as an icon: use an SVG from common/icons.js`);
      if (!isCatalog) {
        for (const s of strings) {
          for (const m of s.value.matchAll(/\S+/g)) {
            const token = bareUtility(m[0]);
            if (PHYSICAL_UTILITY.test(token)) report(s.start + m.index, "physical-utility", `"${m[0]}" is physical: use the logical utility (ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/border-e/rounded-s/rounded-e)`);
            if (BW_COLOR.test(token)) report(s.start + m.index, "bw-color", `"${m[0]}" hard-codes white or black: use a theme token`);
          }
        }
        for (const m of code.matchAll(SCROLLBAR_STYLE_PROP)) report(m.index, "scrollbar", `"${m[0].trim()}" styles a scrollbar: the one scrollbar in components.css is used everywhere`);
        for (const m of code.matchAll(PHYSICAL_STYLE_PROP)) report(m.index, "physical-css", `"${m[0].trim()}" is a physical style property: use the logical one (marginInlineStart, insetInlineEnd, textAlign: "start"…)`);
      }
      if (file.endsWith(".jsx")) {
        for (const s of strings) for (const m of s.value.matchAll(HEX)) report(s.start + m.index, "hex-color", `hard-coded color "${m[0]}": use a theme token (var(--…) or a token utility)`);
        for (const t of toneProblems(code)) report(t.offset, "tone-name", t.message);
      }
    } else {
      const kind = file.endsWith(".html") ? "html" : "css";
      const clean = stripComments(src, kind);
      for (const m of clean.matchAll(ICON)) report(m.index, "unicode-icon", `"${m[0]}" (U+${m[0].codePointAt(0).toString(16).toUpperCase()}) used as an icon: use an inline SVG`);
      // CSS: the whole file; HTML: <style> blocks and style="" attributes.
      const regions = kind === "css"
        ? [{ start: 0, text: clean }]
        : [...clean.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => ({ start: m.index + m[0].indexOf(m[1]), text: m[1] }))
            .concat([...clean.matchAll(/\sstyle\s*=\s*(["'])([\s\S]*?)\1/gi)].map((m) => ({ start: m.index + m[0].indexOf(m[2]), text: m[2] })));
      for (const r of regions) {
        for (const m of r.text.matchAll(SCROLLBAR_CSS)) report(r.start + m.index, "scrollbar", `"${m[0].trim()}" styles a scrollbar: the one scrollbar in components.css is used everywhere`);
        for (const re of PHYSICAL_CSS) for (const m of r.text.matchAll(re)) report(r.start + m.index, "physical-css", `"${m[0].trim()}" is physical: use the logical property (margin-inline-start, inset-inline-end, text-align: start, border-inline-start…)`);
      }
      if (kind === "html") {
        for (const m of clean.matchAll(/\sclass\s*=\s*(["'])([\s\S]*?)\1/gi)) {
          const start = m.index + m[0].indexOf(m[2], m[0].indexOf("="));
          for (const t of m[2].matchAll(/\S+/g)) {
            const token = bareUtility(t[0]);
            if (PHYSICAL_UTILITY.test(token)) report(start + t.index, "physical-utility", `"${t[0]}" is physical: use the logical utility`);
            if (BW_COLOR.test(token)) report(start + t.index, "bw-color", `"${t[0]}" hard-codes white or black: use a theme token`);
          }
        }
      }
    }
  }
  return out.sort((a, b) => (a.file === b.file ? a.line - b.line : a.file < b.file ? -1 : 1));
}

/**
 * Tone values in JSX and component code: the literal strings of `tone=` / `glow=` attributes, `tone = "…"` defaults,
 * `tone: "…"` properties, `tone ?? …` fallbacks and `const somethingTone(s) = { … }` maps. Strings with a space or a
 * hyphen are class names (a map from tone to class), not tones, and are skipped. `glow` must also never be a boolean.
 */
function toneProblems(code) {
  const out = [];
  const literalsIn = (from) => {
    // The expression after an operator: a string, or a balanced {…}/(…)/[…] group with what follows on the same level,
    // ending at a comma, semicolon, closing bracket or JSX attribute boundary on depth 0.
    let j = from;
    while (/\s/.test(code[j] ?? "")) j++;
    const start = j;
    let d = 0;
    let quote = null;
    for (; j < code.length; j++) {
      const c = code[j];
      if (quote) {
        if (c === "\\") j++;
        else if (c === quote || c === "\n") quote = null;
        continue;
      }
      if (c === '"' || c === "'" || c === "`") {
        quote = c;
        continue;
      }
      if ("{([".includes(c)) d++;
      else if ("})]".includes(c)) {
        if (d === 0) break;
        d--;
        if (d === 0 && code[start] === "{" && j > start && code[start - 1] === "=") {
          j++;
          break; // a JSX attribute expression ends with its brace
        }
      } else if (d === 0 && (c === "," || c === ";" || c === "\n" || c === ">" && code[j - 1] !== "=")) break;
      else if (d === 0 && /\s/.test(c) && code[start] === '"') break;
    }
    const text = code.slice(start, j);
    return [...text.matchAll(/(["'])([^"'\n]*)\1/g)].map((m) => ({ value: m[2], offset: start + m.index }));
  };
  // An operand of a comparison (`r.side === "buy" ? …`) is data, not a tone.
  const compared = (offset, length) =>
    /[!=]==?\s*$/.test(code.slice(Math.max(0, offset - 6), offset)) || /^\s*[!=]==?/.test(code.slice(offset + length, offset + length + 6));
  const checkValues = (name, list) => {
    for (const { value, offset } of list) {
      if (compared(offset, value.length + 2)) continue;
      if (/[\s-]/.test(value)) continue;
      if (name === "glow" && value === "") continue;
      if (!TONES.includes(value)) out.push({ offset, message: `"${value}" is not a tone: use ${TONES.join(" | ")}${name === "glow" ? " (or empty)" : ""}` });
    }
  };
  for (const m of code.matchAll(/(?<![\w$.])(tone|glow)\s*(=(?![=>])|:|\?\?|\|\|)/g)) {
    // Skip destructured keys renamed with `tone: kind` (a word after the colon, not a literal or expression of literals).
    checkValues(m[1], literalsIn(m.index + m[0].length));
    const after = code.slice(m.index + m[0].length).match(/^\s*\{?\s*(true|false)\b/);
    if (m[1] === "glow" && after) out.push({ offset: m.index, message: `glow is a tone string or empty, never a boolean (${after[1]})` });
  }
  for (const m of code.matchAll(/(?<![\w$])const\s+(\w*Tones?)\s*=\s*\{/g)) {
    const values = literalsIn(m.index + m[0].length - 1).filter((v) => {
      const before = code.slice(0, v.offset).trimEnd();
      return before.endsWith(":"); // values, not keys
    });
    checkValues("tone", values);
  }
  // A bare `glow` attribute inside a JSX opening tag means glow={true}.
  for (const tag of code.matchAll(/<[A-Z][\w.]*\b[^<>]*?\/?>/g)) {
    for (const g of tag[0].matchAll(/\sglow(?=\s|\/?>)(?!\s*=)/g)) out.push({ offset: tag.index + g.index + 1, message: "glow is a tone string or empty, never a boolean (bare attribute)" });
  }
  return out;
}

await cli(import.meta.url, "lint", check);
