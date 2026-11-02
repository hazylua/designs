// Versioning check for the design system.
//   node styles/check-version.mjs                 checks that VERSION, tokens.css (--ds-version) and the top CHANGELOG entry agree
//   node styles/check-version.mjs <app-folder>    also reads <app-folder>/DESIGN_SYSTEM_VERSION and prints every changelog entry
//                                                 newer than the version the app records (Breaking items first)
// It also checks that every item under a "### Breaking" heading says what to do ("Do: …"), and, without an app folder,
// warns (without failing) when the current version has no git tag v<VERSION> yet.
// Exit codes: 0 up to date, 1 the app is behind or the system's own files disagree, 2 the app records no version.
import { execFileSync } from "node:child_process";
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

/** An entry body split at its "### Heading" lines: the text before the first heading, then one part per heading. */
function sections(body) {
  const parts = body.split(/^### +(.+?)[ \t]*\r?$/m);
  const out = [{ heading: null, text: parts[0].trim() }];
  for (let i = 1; i < parts.length; i += 2) out.push({ heading: parts[i].trim(), text: (parts[i + 1] ?? "").trim() });
  return out;
}
/** Top-level list items ("- …" with their continuation lines). */
const items = (text) => text.split(/^(?=[-*] )/m).map((t) => t.trim()).filter((t) => /^[-*] /.test(t));
const isBreaking = (s) => /^breaking\b/i.test(s.heading ?? "");
/** The body with its Breaking section(s) first, so whoever applies an entry reads what they must change before the rest. */
function breakingFirst(body) {
  const [preamble, ...rest] = sections(body);
  const ordered = [preamble, ...rest.filter(isBreaking), ...rest.filter((s) => !isBreaking(s))];
  return ordered.filter((s) => s.heading || s.text).map((s) => (s.heading ? `### ${s.heading}\n\n${s.text}` : s.text)).join("\n\n");
}

const changelogOk = !failed;
for (const e of entries) {
  for (const s of sections(e.body).filter(isBreaking)) {
    for (const item of items(s.text)) {
      if (!/\bDo:/.test(item)) problem(`CHANGELOG ${e.version}: a Breaking item does not say what to do ("Do: …"): ${item.replace(/\s+/g, " ").slice(0, 80)}`);
    }
  }
}
if (changelogOk && !failed) console.log("ok   every Breaking item in CHANGELOG says what to do");

const appArg = process.argv[2];
if (!appArg && SEMVER.test(current)) {
  // A release is a tag. Not having one yet is normal while the release is being prepared, so this only warns.
  try {
    const tags = execFileSync("git", ["tag", "--list", `v${current}`], { cwd: here, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    if (tags.split(/\r?\n/).includes(`v${current}`)) console.log(`ok   git tag v${current} exists`);
    else console.log(`WARN git tag v${current} does not exist yet: tag the release commit`);
  } catch {
    console.log(`WARN could not list git tags (git missing or not a repository): tag v${current} not checked`);
  }
}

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
    for (const e of newer) console.log(`\n## ${e.version} (${e.date})\n${breakingFirst(e.body)}`);
    console.log(`\nWhen every Breaking item is applied, write ${current} into ${file}.`);
    failed = true;
  }
}
process.exit(failed ? 1 : 0);
