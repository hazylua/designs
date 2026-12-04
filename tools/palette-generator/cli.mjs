// Generates palettes from the command line. Plain Node 22 or later, no dependencies.
//   node tools/palette-generator/cli.mjs                 the defaults, as JSON on stdout
//   node tools/palette-generator/cli.mjs config.json     a config merged over the defaults (see engine/defaults.mjs)
//   node tools/palette-generator/cli.mjs --examples      rewrites examples/<name>.json from examples/<name>.config.json
// Exit status: 0 when every error-level check passes, 1 when one fails, 2 when the config can't be used.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { generate, PaletteConfigError } from "./engine/index.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);

function run(config) {
  try {
    return generate(config);
  } catch (e) {
    if (!(e instanceof PaletteConfigError)) throw e;
    console.error(`config error: ${e.code} ${JSON.stringify(e.detail)}`);
    process.exit(2);
  }
}

if (args[0] === "--examples") {
  const dir = join(here, "examples");
  let failed = false;
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".config.json")).sort()) {
    const result = run(JSON.parse(readFileSync(join(dir, f), "utf8")));
    const out = f.replace(/\.config\.json$/, ".json");
    writeFileSync(join(dir, out), `${JSON.stringify(result, null, 2)}\n`);
    const { error, warning } = result.validation.counts;
    console.log(`${out}: ${error} errors, ${warning} warnings`);
    failed ||= !result.validation.passed;
  }
  process.exit(failed ? 1 : 0);
} else {
  const config = args[0] ? JSON.parse(readFileSync(args[0], "utf8")) : {};
  const result = run(config);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.validation.passed ? 0 : 1);
}
