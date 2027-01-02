import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatedProblems } from "./generate.mjs";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function minify(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([{};]) ?/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

export function bundleParts(dir = here) {
  const entry = readFileSync(join(dir, "self-web.css"), "utf8");
  const layers = entry.match(/^@layer [^;]+;/m)?.[0];
  if (!layers) throw new Error("self-web.css has no @layer statement");
  const imports = [...entry.matchAll(/^@import url\("([^"]+)"\);/gm)].map((m) => m[1]);
  return { layers, imports };
}

export function bundle(dir = here) {
  const { layers, imports } = bundleParts(dir);
  const version = readFileSync(join(dir, "DESIGN_SYSTEM_VERSION"), "utf8").trim();
  const body = minify([layers, ...imports.map((f) => readFileSync(join(dir, f), "utf8"))].join("\n"));
  return `/* SELF ${version}, SELF Web: self-web.css in one file. Written by tools/build.mjs. */\n${body}\n`;
}

const alone = (file) => (dir = here) => {
  const version = readFileSync(join(dir, "DESIGN_SYSTEM_VERSION"), "utf8").trim();
  return `/* SELF ${version}, SELF Web: ${file} in one line. Written by tools/build.mjs. */\n${minify(readFileSync(join(dir, file), "utf8"))}\n`;
};
export const themes = alone("themes.css");
export const drawings = alone("drawings.css");

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = generatedProblems();
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const out = resolve(process.argv[2] ?? join(here, "dist"));
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "fonts"), { recursive: true });
  writeFileSync(join(out, "self-web.min.css"), bundle());
  writeFileSync(join(out, "themes.min.css"), themes());
  writeFileSync(join(out, "drawings.min.css"), drawings());
  for (const f of readdirSync(join(here, "fonts"))) copyFileSync(join(here, "fonts", f), join(out, "fonts", f));
  for (const f of ["wordmark.js", "wordmark-LICENSE.txt"]) copyFileSync(join(here, f), join(out, f));
  console.log(`wrote ${out}/self-web.min.css, themes.min.css, drawings.min.css, its fonts and wordmark.js`);
}
