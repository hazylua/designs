// Runs every design-system check and exits 1 if any fails. `npm test` at the repository root calls this.
// Usage: node styles/checks/run.mjs [styles-folder]   (or set DS_ROOT; defaults to the styles folder of this repository)
//   themes/check.mjs and check-version.mjs are scripts and run as child processes from the styles folder under test;
//   the checks in this folder are modules whose check(root) returns a list of failures.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { format, stylesRoot } from "./lib.mjs";
import { check as i18n } from "./i18n.mjs";
import { check as lint } from "./lint.mjs";
import { check as parity } from "./parity.mjs";

const root = stylesRoot(process.argv[2]);
const results = [];

const script = (name, file) => {
  const path = join(root, file);
  if (!existsSync(path)) return results.push({ name, ok: false, detail: [`${file} does not exist`] });
  const r = spawnSync(process.execPath, [path], { cwd: root, encoding: "utf8" });
  const output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trimEnd();
  const lines = output.split(/\r?\n/).filter((l) => /^\s*(FAIL|WARN)|^\s+\S.*:\s[\d.]+:1/.test(l));
  results.push({ name, ok: r.status === 0, detail: r.status === 0 ? lines.filter((l) => /WARN/.test(l)) : lines.length ? lines : [output] });
};
const module = async (name, check) => {
  try {
    const failures = await check(root);
    results.push({ name, ok: failures.length === 0, detail: failures.map((f) => `FAIL ${format(f)}`) });
  } catch (e) {
    results.push({ name, ok: false, detail: [`crashed: ${e.stack ?? e}`] });
  }
};

script("themes", "themes/check.mjs");
script("version", "check-version.mjs");
await module("i18n", i18n);
await module("lint", lint);
await module("parity", parity);

for (const r of results) {
  console.log(`\n${r.ok ? "ok  " : "FAIL"} ${r.name}`);
  for (const line of r.detail) console.log(`  ${line.trim()}`);
}
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed${failed.length ? `; failed: ${failed.map((r) => r.name).join(", ")}` : ""}.`);
process.exit(failed.length ? 1 : 0);
