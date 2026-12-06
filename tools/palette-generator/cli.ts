// Generates palettes from the command line. Node 22.18 or later, which runs TypeScript directly.
//   node cli.ts                 the defaults, as JSON on stdout
//   node cli.ts config.json     a config merged over the defaults (see src/palettes/rules/defaults.ts)
//   node cli.ts --examples      rewrites examples/<name>.json from examples/<name>.config.json
//   node cli.ts --tokens <dir>  writes the colors of the design system in <dir> (systems/self) from its palettes.json
//                               into its tokens.json and tokens/light.json and tokens/dark.json, and the shape
//                               palettes.json must have into its schemas/palettes.schema.json
// Exit status: 0 when every error-level check passes, 1 when one fails, 2 when the config can't be used.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generate, type ConfigOverrides, type PaletteResult } from "./src/palettes/index.ts";
import { systemPaletteConfig, systemPaletteSchema } from "./src/api/index.ts";
import { standaloneConfig, tokenFiles, type TokenFiles } from "./src/tokens/index.ts";

const args = process.argv.slice(2);

function run(config: ConfigOverrides): PaletteResult {
  const result = generate(config);
  if (result.ok) return result.value;
  console.error(`config error: ${result.error.code} ${JSON.stringify(result.error.detail)}`);
  process.exit(2);
}

const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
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
} else if (args[0] === "--tokens") {
  const dir = args[1];
  if (!dir) {
    console.error("usage: node cli.ts --tokens <system-folder>");
    process.exit(2);
  }
  const parsed = systemPaletteConfig.safeParse(read(join(dir, "palettes.json")));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) console.error(`palettes.json ${issue.path.join(".")}: ${issue.message}`);
    process.exit(2);
  }
  const config = standaloneConfig(parsed.data);
  if (!config.ok) {
    console.error(`config error: ${config.error.code} ${JSON.stringify(config.error.detail)}`);
    process.exit(2);
  }
  const paths: Record<keyof TokenFiles, string> = {
    base: join(dir, "tokens.json"),
    light: join(dir, "tokens", "light.json"),
    dark: join(dir, "tokens", "dark.json"),
  };
  const result = run(config.value);
  const files = tokenFiles(result, { base: read(paths.base), light: read(paths.light), dark: read(paths.dark) });
  if (!files.ok) {
    console.error(`token error: ${files.error.code} ${JSON.stringify(files.error.detail)}`);
    process.exit(2);
  }
  for (const key of ["base", "light", "dark"] as const) writeFileSync(paths[key], `${JSON.stringify(files.value[key], null, 2)}\n`);
  writeFileSync(join(dir, "schemas", "palettes.schema.json"), `${JSON.stringify(systemPaletteSchema(), null, 2)}\n`);
  const { error, warning } = result.validation.counts;
  console.log(`wrote ${Object.values(paths).join(", ")}: ${error} errors, ${warning} warnings`);
  process.exit(result.validation.passed ? 0 : 1);
} else {
  const result = run(args[0] ? readConfig(args[0]) : {});
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.validation.passed ? 0 : 1);
}
