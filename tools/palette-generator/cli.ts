// Generates palettes from the command line. Node 22.18 or later, which runs TypeScript directly.
//   node cli.ts                 the defaults, as JSON on stdout
//   node cli.ts config.json     a config merged over the defaults (see src/palettes/rules/defaults.ts)
//   node cli.ts --examples      rewrites examples/<name>.json from examples/<name>.config.json
// Exit status: 0 when every error-level check passes, 1 when one fails, 2 when the config can't be used.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { generate, type ConfigOverrides, type PaletteResult } from "./src/palettes/index.ts";

const args = process.argv.slice(2);

function run(config: ConfigOverrides): PaletteResult {
  const result = generate(config);
  if (result.ok) return result.value;
  console.error(`config error: ${result.error.code} ${JSON.stringify(result.error.detail)}`);
  process.exit(2);
}

const readConfig = (path: string | URL): ConfigOverrides => JSON.parse(readFileSync(path, "utf8")) as ConfigOverrides;

if (args[0] === "--examples") {
  const dir = new URL("./examples/", import.meta.url);
  let failed = false;
  for (const file of readdirSync(dir)
    .filter((n) => n.endsWith(".config.json"))
    .toSorted()) {
    const result = run(readConfig(new URL(file, dir)));
    const out = file.replace(/\.config\.json$/, ".json");
    writeFileSync(new URL(out, dir), `${JSON.stringify(result, null, 2)}\n`);
    const { error, warning } = result.validation.counts;
    console.log(`${out}: ${error} errors, ${warning} warnings`);
    failed ||= !result.validation.passed;
  }
  process.exit(failed ? 1 : 0);
} else {
  const result = run(args[0] ? readConfig(args[0]) : {});
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.validation.passed ? 0 : 1);
}
