// Checks a plan file before a session uses it: its shape, and each candidate of each round tried on its own against
// its system's check as the system is now. Exits 1 when a candidate fails, 2 when the plan cannot be read.
//
//   pnpm check-plan <name>.json        (a file in plans/)
import { basename } from "node:path";
import { merge, readPlan, SIDES } from "./src/candidates/index.ts";
import { discard, tryChanges } from "./src/systems/index.ts";

const name = process.argv[process.argv.indexOf("--check") + 1];
if (!process.argv.includes("--check") || !name) {
  console.error("usage: node cli.ts --check <plan.json>");
  process.exit(2);
}
const plan = readPlan(basename(name));
if (!plan.ok) {
  console.error(plan.error);
  process.exit(2);
}
let failed = 0;
for (const [i, round] of plan.value.rounds.entries()) {
  console.log(`round ${i + 1}: ${round.prompt}`);
  for (const side of SIDES) {
    const trial = tryChanges(plan.value.system, merge(round.candidates[side]));
    discard(trial);
    console.log(`  ${side}: ${trial.problems.length ? `${trial.problems.length} problem(s)` : "passes the check"}`);
    for (const p of trial.problems) console.log(`    ${p}`);
    for (const p of trial.release) console.log(`    to keep it, STYLES.md must change: ${p}`);
    if (trial.problems.length) failed++;
  }
}
process.exit(failed ? 1 : 0);
