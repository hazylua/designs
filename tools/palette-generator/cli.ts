import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { generate, type ConfigOverrides, type PaletteResult } from "./src/palettes/index.ts";
import { systemPaletteConfig, systemPaletteSchema } from "./src/api/index.ts";
import { standaloneConfigs, tokenFiles } from "./src/tokens/index.ts";

const args = process.argv.slice(2);

function run(config: ConfigOverrides): PaletteResult {
  const result = generate(config);
  if (result.ok) return result.value;
  console.error(`config error: ${result.error.code} ${JSON.stringify(result.error.detail)}`);
  process.exit(2);
}

const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
const write = (path: string, value: unknown) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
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
  const configs = standaloneConfigs(parsed.data);
  if (!configs.ok) {
    console.error(`config error: ${configs.error.code} ${JSON.stringify(configs.error.detail)}`);
    process.exit(2);
  }
  const results = configs.value.map(({ id, name, config }) => ({ id, name, result: run(config) }));
  const modePath = (mode: "light" | "dark") => join(dir, "tokens", `${mode}.json`);
  const files = tokenFiles(results, { light: read(modePath("light")), dark: read(modePath("dark")) });
  if (!files.ok) {
    console.error(`token error: ${files.error.code} ${JSON.stringify(files.error.detail)}`);
    process.exit(2);
  }
  const themesDir = join(dir, "tokens", "themes");
  mkdirSync(themesDir, { recursive: true });
  for (const mode of ["light", "dark"] as const) write(modePath(mode), files.value[mode]);
  for (const [id, file] of Object.entries(files.value.themes)) write(join(themesDir, `${id}.json`), file);
  write(join(dir, "schemas", "palettes.schema.json"), systemPaletteSchema());
  for (const { id, result } of results) console.log(`wrote ${id}: ${result.validation.counts.error} errors, ${result.validation.counts.warning} warnings`);
  process.exit(results.every(({ result }) => result.validation.passed) ? 0 : 1);
} else {
  const result = run(args[0] ? readConfig(args[0]) : {});
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  process.exit(result.validation.passed ? 0 : 1);
}
