// Versioning check for the design system.
//   node styles/check-version.mjs                 checks that VERSION, tokens.css (--ds-version) and the top CHANGELOG entry agree
//   node styles/check-version.mjs <app-folder>    also reads <app-folder>/DESIGN_SYSTEM_VERSION and prints every changelog entry
//                                                 newer than the version the app records (Breaking items first)
// Exit codes: 0 up to date, 1 the app is behind or the system's own files disagree, 2 the app records no version.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SEMVER = /^\d+\.\d+\.\d+$/;
const cmp = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

const current = readFileSync(join(here, "VERSION"), "utf8").trim();
const css = readFileSync(join(here, "tokens.css"), "utf8").match(/--ds-version:\s*"([^"]+)"/)?.[1];
const changelog = readFileSync(join(here, "CHANGELOG.md"), "utf8");
const entries = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] - (\S+)\r?\n([\s\S]*?)(?=^## \[|(?![\s\S]))/gm)].map((m) => ({ version: m[1], date: m[2], body: m[3].trim() }));

let failed = false;
const problem = (message) => {
  console.log(`FAIL ${message}`);
  failed = true;
};
if (!SEMVER.test(current)) problem(`VERSION is "${current}", not MAJOR.MINOR.PATCH`);
if (css !== current) problem(`tokens.css --ds-version is "${css}" but VERSION is "${current}"`);
if (entries[0]?.version !== current) problem(`the top CHANGELOG entry is "${entries[0]?.version}" but VERSION is "${current}"`);
if (!failed) console.log(`ok   design system ${current}: VERSION, tokens.css and CHANGELOG agree`);

const appArg = process.argv[2];
if (appArg) {
  const file = join(resolve(appArg), "DESIGN_SYSTEM_VERSION");
  if (!existsSync(file)) {
    console.log(`\nNO RECORD ${file} does not exist. Audit the app against the current design system, then create the file containing: ${current}`);
    process.exit(2);
  }
  const recorded = readFileSync(file, "utf8").split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith("#"));
  if (!SEMVER.test(recorded ?? "")) {
    console.log(`\nFAIL ${file} must hold one MAJOR.MINOR.PATCH line, found "${recorded}"`);
    process.exit(1);
  }
  const cmpResult = cmp(recorded, current);
  if (cmpResult === 0) console.log(`ok   the app follows ${recorded}, the current version`);
  else if (cmpResult > 0) {
    console.log(`\nFAIL the app records ${recorded}, newer than this design system (${current}). Update the design system copy first.`);
    failed = true;
  } else {
    const newer = entries.filter((e) => cmp(e.version, recorded) > 0).sort((a, b) => cmp(a.version, b.version));
    const major = newer.some((e) => cmp(e.version.split(".")[0] + ".0.0", recorded.split(".")[0] + ".0.0") > 0);
    console.log(`\nThe app follows ${recorded}; the design system is ${current}${major ? " (includes breaking changes)" : ""}. Entries to apply, oldest first:`);
    for (const e of newer) console.log(`\n## ${e.version} (${e.date})\n${e.body}`);
    console.log(`\nWhen every Breaking item is applied, write ${current} into ${file}.`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
