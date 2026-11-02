// Shared helpers for the checks in this folder. Plain Node, no dependencies.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The styles folder the checks run against: an explicit argument, else $DS_ROOT, else the folder above this one. */
export function stylesRoot(arg) {
  const root = arg ?? process.env.DS_ROOT;
  return root ? resolve(root) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
}

/** Every file under `dir` whose extension is in `exts`, skipping node_modules and dot folders. */
export function walk(dir, exts) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path, exts));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(path);
  }
  return out.sort();
}

export const read = (path) => readFileSync(path, "utf8");

/** A failure as the checks report it. */
export const failure = (root, file, line, rule, message) => ({
  file: relative(resolve(root, ".."), file).split(sep).join("/"),
  line,
  rule,
  message,
});
export const format = (f) => `${f.file}${f.line ? `:${f.line}` : ""}  ${f.rule ? `[${f.rule}] ` : ""}${f.message}`;

/** Maps an offset in `src` to a 1-based line number. */
export function lineIndex(src) {
  const starts = [0];
  for (let i = 0; i < src.length; i++) if (src[i] === "\n") starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/**
 * `check-ignore: <rule> <reason>` escapes, per line. Returns a function (line, rule) => boolean and a list of escapes that
 * give no reason (reported as failures: an exception must say why).
 */
export function ignores(src) {
  const map = new Map();
  const bare = [];
  src.split("\n").forEach((text, i) => {
    for (const m of text.matchAll(/check-ignore:\s*([\w-]+)([^\n]*)/g)) {
      const reason = m[2].replace(/\*\/|-->|[{}]/g, "").trim();
      if (!/\p{L}{2,}/u.test(reason)) bare.push({ line: i + 1, rule: m[1] });
      else map.set(`${i + 1} ${m[1]}`, reason);
    }
  });
  return { ignored: (line, rule) => map.has(`${line} ${rule}`), bare };
}

const REGEX_BEFORE = new Set(["(", ",", "=", ":", "[", "!", "&", "|", "?", "{", "}", ";", "+", "-", "*", "%", "~", "^", ""]);
const REGEX_KEYWORDS = /(?:^|[^\w$])(?:return|typeof|case|in|of|delete|void|throw|new|else|do|yield|await)$/;

/**
 * Splits JavaScript or JSX into what the checks need: `code` is the source with every comment blanked (newlines kept, so
 * offsets and lines still match) and `strings` lists string literals, JSX attribute strings and template-literal chunks
 * with their offsets. A heuristic tokenizer: it knows comments, strings, templates with nested `${}` and regex literals,
 * which is enough for these sources. A quote in JSX text ends at the end of its line, so damage stays on one line.
 */
export function scanJs(src) {
  const code = src.split("");
  const strings = [];
  const blank = (from, to) => {
    for (let k = from; k < to; k++) if (code[k] !== "\n" && code[k] !== "\r") code[k] = " ";
  };
  const stack = []; // brace depth at each open `${`
  let depth = 0;
  let i = 0;
  let last = ""; // last significant character in code
  let lastStart = 0;

  const readTemplate = (start) => {
    // Reads from `start` (just after "`" or "}") to the closing "`" or the next "${".
    let j = start;
    while (j < src.length) {
      if (src[j] === "\\") j += 2;
      else if (src[j] === "`") {
        strings.push({ start, value: src.slice(start, j) });
        return { end: j + 1, open: false };
      } else if (src[j] === "$" && src[j + 1] === "{") {
        strings.push({ start, value: src.slice(start, j) });
        return { end: j + 2, open: true };
      } else j++;
    }
    strings.push({ start, value: src.slice(start) });
    return { end: src.length, open: false };
  };

  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === "/" && n === "/") {
      const end = src.indexOf("\n", i);
      const stop = end === -1 ? src.length : end;
      blank(i, stop);
      i = stop;
    } else if (c === "/" && n === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end === -1 ? src.length : end + 2;
      blank(i, stop);
      i = stop;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
      strings.push({ start: i + 1, value: src.slice(i + 1, j) });
      i = j + 1;
      last = c;
    } else if (c === "`") {
      const r = readTemplate(i + 1);
      i = r.end;
      if (r.open) {
        stack.push(depth);
        depth++;
        last = "{";
      } else last = "`";
    } else if (c === "/" && (REGEX_BEFORE.has(last) || REGEX_KEYWORDS.test(src.slice(lastStart, i).trimEnd()))) {
      let j = i + 1;
      let cls = false;
      while (j < src.length && src[j] !== "\n") {
        if (src[j] === "\\") j++;
        else if (src[j] === "[") cls = true;
        else if (src[j] === "]") cls = false;
        else if (src[j] === "/" && !cls) break;
        j++;
      }
      if (src[j] === "/") {
        i = j + 1;
        while (/[a-z]/i.test(src[i] ?? "")) i++;
        last = ")";
      } else {
        i++;
        last = "/";
      }
    } else {
      if (c === "{") depth++;
      else if (c === "}") {
        depth--;
        if (stack.length && depth === stack[stack.length - 1]) {
          stack.pop();
          const r = readTemplate(i + 1);
          i = r.end;
          if (r.open) {
            stack.push(depth);
            depth++;
            last = "{";
          } else last = "`";
          continue;
        }
      }
      if (!/\s/.test(c)) {
        if (/[\w$]/.test(c)) {
          if (!/[\w$]/.test(last)) lastStart = i;
          last = "a";
        } else {
          last = c;
          lastStart = i + 1;
        }
      }
      i++;
    }
  }
  return { code: code.join(""), strings };
}

/** Blanks `<!-- -->` (HTML) or `/* *\/` (CSS) comments, keeping newlines. */
export function stripComments(src, kind) {
  const re = kind === "html" ? /<!--[\s\S]*?-->/g : /\/\*[\s\S]*?\*\//g;
  return src.replace(re, (m) => m.replace(/[^\r\n]/g, " "));
}

/** Runs a check module's `check(root)` from the command line: prints failures and exits 1 if there are any. */
export async function cli(importMetaUrl, name, check) {
  if (!process.argv[1] || pathToFileURL(resolve(process.argv[1])).href !== importMetaUrl) return;
  const root = stylesRoot(process.argv[2]);
  const failures = await check(root);
  for (const f of failures) console.log(`FAIL ${format(f)}`);
  console.log(failures.length ? `\n${name}: ${failures.length} problem(s).` : `ok   ${name}: no problems`);
  process.exit(failures.length ? 1 : 0);
}
