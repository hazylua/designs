// Builds what a page links instead of self-web.css: one file holding the five self-web.css imports, in its order, with
// comments and spare whitespace taken out, and the font files beside it. Tooling, not part of the definition: plain
// Node 20 or later, no dependencies.
//
//   node tools/build.mjs [folder]     writes <folder>/self-web.min.css and <folder>/fonts/ (default: dist/)
//
// It builds from the committed files, and stops if any differs from what the generator writes now, so a bundle is
// never older than the definition.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatedProblems } from "./generate.mjs";

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * CSS with its comments and spare whitespace taken out. Only what cannot change a rule's meaning goes: whitespace runs
 * become one space, and spaces next to braces and semicolons go. Spaces beside a colon or a comma stay, since one
 * before a colon can be a descendant combinator (`.a :hover`).
 */
export function minify(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([{};]) ?/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

/** The files self-web.css imports, in its order, and its layer statement. */
export function bundleParts(dir = here) {
  const entry = readFileSync(join(dir, "self-web.css"), "utf8");
  const layers = entry.match(/^@layer [^;]+;/m)?.[0];
  if (!layers) throw new Error("self-web.css has no @layer statement");
  const imports = [...entry.matchAll(/^@import url\("([^"]+)"\);/gm)].map((m) => m[1]);
  return { layers, imports };
}

/** self-web.min.css: the layer statement, then each imported file, minified, under one line naming the version. */
export function bundle(dir = here) {
  const { layers, imports } = bundleParts(dir);
  const version = readFileSync(join(dir, "DESIGN_SYSTEM_VERSION"), "utf8").trim();
  const body = minify([layers, ...imports.map((f) => readFileSync(join(dir, f), "utf8"))].join("\n"));
  return `/* SELF ${version}, SELF Web: self-web.css in one file. Written by tools/build.mjs. */\n${body}\n`;
}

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
  // The fonts, with each family's license.
  for (const f of readdirSync(join(here, "fonts"))) copyFileSync(join(here, "fonts", f), join(out, "fonts", f));
  console.log(`wrote ${out}/self-web.min.css and its fonts`);
}
