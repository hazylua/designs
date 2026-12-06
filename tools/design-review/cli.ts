// Checks a pair file before a session uses it: its shape, and each candidate tried on its own against its system's
// check as the system is now. Exits 1 when a candidate fails, 2 when the pair cannot be read.
//
//   pnpm check-pair <name>.json        (a file in pairs/)
import { basename } from "node:path";
import { merge, readPair, SIDES } from "./src/candidates/index.ts";
import { discard, tryChanges } from "./src/systems/index.ts";

const name = process.argv[process.argv.indexOf("--check") + 1];
if (!process.argv.includes("--check") || !name) {
  console.error("usage: node cli.ts --check <pair.json>");
  process.exit(2);
}
const pair = readPair(basename(name));
if (!pair.ok) {
  console.error(pair.error);
  process.exit(2);
}
let failed = 0;
for (const side of SIDES) {
  const trial = tryChanges(pair.value.system, merge(pair.value.candidates[side]));
  discard(trial);
  console.log(`${side}: ${trial.problems.length ? `${trial.problems.length} problem(s)` : "passes the check"}`);
  for (const p of trial.problems) console.log(`  ${p}`);
  for (const p of trial.release) console.log(`  to keep it, STYLES.md must change: ${p}`);
  if (trial.problems.length) failed++;
}
process.exit(failed ? 1 : 0);
