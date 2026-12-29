import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const defaultRoot = resolve(here, "..");
const FILE = "brand/wordmark.json";
const toolIcons = JSON.parse(readFileSync(join(defaultRoot, "brand/tool-icons.json"), "utf8"));
const CHARACTERS = "abcdefghijklmnopqrstuvwxyz0123456789";

export const loadWordmark = (root = defaultRoot) => JSON.parse(readFileSync(join(root, FILE), "utf8"));

export function composeWordmark(address, drawing) {
  const [, lead, name] = /^(hazylua)?:\/\/((?:[a-z0-9]+(?:-[a-z0-9]+)*)?)$/.exec(address) ?? [];
  if (name === undefined) throw new Error(`"${address}" is not hazylua:// or :// followed by a name in lowercase letters, digits and single hyphens`);
  const round = (n) => Math.round(n * 100) / 100;
  const shapes = [];
  let x = 0;
  const place = (part, d, at) => {
    const moved = d.replace(/M(-?[\d.]+)[ ,]?(-?[\d.]+)/g, (_, px, py) => `M${round(Number(px) + at)} ${py}`);
    const same = shapes.find((s) => s.part === part);
    if (same) same.d += moved;
    else shapes.push({ part, d: moved });
  };
  const write = (part, word) => {
    [...word].forEach((c, i) => {
      if (i) x += drawing.kerning[word[i - 1] + c] ?? 0;
      place(part, drawing.glyphs[c].d, x);
      x += drawing.glyphs[c].advance;
    });
  };
  if (lead) {
    write("hazy", "hazy");
    write("lua", "lua");
    x += drawing.scheme.before;
  }
  for (const [part, d] of Object.entries(drawing.scheme.shapes)) place(part, d, x);
  x += drawing.scheme.advance;
  const words = name.split("-");
  const last = words.pop();
  for (const word of words) {
    write("name-start", word);
    x += drawing["word-gap"];
  }
  write("name-end", last);
  place("caret", drawing.caret.shape, x + drawing.caret.before);
  const { top, height } = drawing.box;
  return { viewBox: `0 ${top} ${round(x + drawing.caret.before + drawing.caret.advance)} ${height}`, shapes };
}

export function composeIcon({ icon }, tool = "hazylua") {
  const viewBox = `1 1 ${icon.size - 2} ${icon.size - 2}`;
  if (tool === "hazylua") return { viewBox, shapes: [{ part: "ground", d: icon.ground }, { part: "figure", d: icon.moon, stroke: icon.stroke }] };
  const { ground, figure } = toolIcons[tool];
  return { viewBox, shapes: [{ part: "ground", d: ground }, { part: "figure", d: figure }] };
}

export function wordmarkProblems(drawing) {
  const out = [];
  if (!drawing.source?.version) out.push("brand/wordmark.json names no source version");
  for (const c of CHARACTERS) if (!(drawing.glyphs?.[c]?.advance > 0) || !/^M/.test(drawing.glyphs[c].d)) out.push(`brand/wordmark.json draws no ${c}`);
  const paths = [...Object.values(drawing.glyphs ?? {}).map((g) => g.d), ...Object.values(drawing.scheme.shapes), drawing.caret.shape];
  if (paths.some((d) => /[A-LN-Z]/.test(d) || /m/.test(d))) out.push("brand/wordmark.json: every contour starts with an absolute M and goes on in relative commands, so a shape moves by its M alone");
  return out;
}

export const INKS = {
  hazy: "color-brand-haze",
  lua: "color-text",
  scheme: "color-brand",
  "scheme-end": "color-brand-scheme-end",
  "name-start": "color-brand-haze",
  "name-end": "color-text",
};

function restingShapes(address, drawing) {
  const { viewBox, shapes } = composeWordmark(address, drawing);
  const [x, top, width, height] = viewBox.split(" ").map(Number);
  const end = Math.round((width - drawing.caret.before - drawing.caret.advance) * 100) / 100;
  return { width: end, height, viewBox: `${x} ${top} ${end} ${height}`, shapes: shapes.filter((s) => INKS[s.part]) };
}

export function wordmarkSvg(address, drawing) {
  const { viewBox, shapes } = restingShapes(address, drawing);
  return `<svg class="wordmark" viewBox="${viewBox}" role="img" aria-label="${address}">${shapes.map((s) => `<path style="fill:var(--${INKS[s.part]})" d="${s.d}"/>`).join("")}</svg>`;
}

const hex = (color) => `#${color.components.map((n) => Math.round(n * 255).toString(16).padStart(2, "0")).join("")}`;

export function brandFiles(drawing, { light, dark }) {
  const { viewBox, width, height, shapes } = restingShapes("hazylua://", drawing);
  const paint = (tokens) => shapes.map(({ part }) => `.${part} { fill: var(--${INKS[part]}, ${hex(tokens[INKS[part]])}); }`).join(" ");
  const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${width * 2}" height="${height * 2}" role="img" aria-label="hazylua://" overflow="visible">
  <style>
    ${paint(light)}
    @media (prefers-color-scheme: dark) { ${paint(dark)} }
  </style>
${shapes.map((s) => `  <path class="${s.part}" d="${s.d}"/>`).join("\n")}
</svg>
`;
  const { size, stroke, ground, moon } = drawing.icon;
  const pair = (back, front) => `.ground { fill: ${back}; } .moon { fill: ${front}; stroke: ${front}; }`;
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="hazylua">
  <style>
    ${pair("#000", "#fff")}
    @media (prefers-color-scheme: dark) { ${pair("#fff", "#000")} }
  </style>
  <path class="ground" d="${ground}"/>
  <path class="moon" stroke-width="${stroke}" stroke-linejoin="round" d="${moon}"/>
</svg>
`;
  return { "brand/hazylua-logo.svg": logo, "brand/hazylua-icon.svg": icon };
}

export function brandFileProblems(root, drawing, modes) {
  return Object.entries(brandFiles(drawing, modes))
    .filter(([file, text]) => !existsSync(join(root, file)) || readFileSync(join(root, file), "utf8").replace(/\r\n/g, "\n") !== text)
    .map(([file]) => `the brand's ${file} is not what tools/wordmark.mjs writes now: run node systems/self/tools/wordmark.mjs --write`);
}

function outline(commands) {
  const round = (n) => Math.round(n * 100) / 100;
  const letters = { lineTo: "l", quadraticCurveTo: "q", bezierCurveTo: "c" };
  let [x, y] = [0, 0];
  let d = "";
  for (const { command, args } of commands) {
    if (command === "closePath") d += "z";
    else if (command === "moveTo") {
      [x, y] = [round(args[0]), round(-args[1])];
      d += `M${x} ${y}`;
    } else {
      const points = args.map((n, i) => round(i % 2 ? -n : n));
      d += letters[command] + points.map((n, i) => round(n - (i % 2 ? y : x))).join(" ").replace(/ -/g, "-");
      [x, y] = points.slice(-2);
    }
  }
  return d;
}

function readLetters(folder, drawing) {
  const need = createRequire(join(resolve(folder), "package.json"));
  const pkg = join(resolve(folder), "node_modules", drawing.source.package);
  const { version } = JSON.parse(readFileSync(join(pkg, "package.json"), "utf8"));
  if (version !== drawing.source.version) throw new Error(`the package is ${drawing.source.package} ${version}; ${FILE} pins ${drawing.source.version}. Change it there first.`);
  const font = need("fontkit").openSync(join(pkg, "files", drawing.source.file));
  const scale = 100 / font.unitsPerEm;
  const round = (n) => Math.round(n * 100) / 100;
  const advance = (text) => font.layout(text).positions.map((p) => p.xAdvance * scale);
  const glyphs = {};
  const kerning = {};
  for (const c of CHARACTERS) glyphs[c] = { advance: round(advance(c)[0]), d: outline(font.layout(c).glyphs[0].path.scale(scale).commands) };
  for (const a of CHARACTERS) for (const b of CHARACTERS) {
    const both = advance(a + b);
    const kern = both.length === 2 ? round(both[0] - advance(a)[0]) : 0;
    if (kern) kerning[a + b] = kern;
  }
  return { ...drawing, kerning, glyphs };
}

function wordmarkText({ kerning, glyphs, ...head }) {
  const pairs = Object.entries(kerning).map(([k, v]) => `${JSON.stringify(k)}: ${v}`);
  const rows = Array.from({ length: Math.ceil(pairs.length / 12) }, (_, i) => `    ${pairs.slice(i * 12, i * 12 + 12).join(", ")}`);
  const letters = Object.entries(glyphs).map(([c, g]) => `    ${JSON.stringify(c)}: ${JSON.stringify(g)}`);
  return `${JSON.stringify(head, null, 2).replace(/\n}$/, "")},\n  "kerning": {\n${rows.join(",\n")}\n  },\n  "glyphs": {\n${letters.join(",\n")}\n  }\n}\n`;
}

export function modeTokens(resolvedSets) {
  const of = (mode) => resolvedSets.find((s) => s.combo.mode === mode).tokens;
  return { light: of("light"), dark: of("dark") };
}

async function main() {
  const [arg] = process.argv.slice(2);
  if (arg === "--write") {
    const { system } = await import("./check.mjs");
    for (const [file, text] of Object.entries(brandFiles(loadWordmark(), modeTokens(system.sets)))) writeFileSync(join(defaultRoot, file), text);
    console.log("wrote brand/hazylua-logo.svg and brand/hazylua-icon.svg");
  } else if (arg) {
    writeFileSync(join(defaultRoot, FILE), wordmarkText(readLetters(arg, loadWordmark())));
    console.log(`wrote the letters in ${FILE}`);
  } else {
    console.error("usage: node systems/self/tools/wordmark.mjs --write | <folder with fontkit and the letters' package installed>");
    process.exitCode = 2;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
