import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LAYOUT = /^(display|inline-size|block-size|width|height|inset-|top|bottom|left|right|min-|max-|perspective-origin|transform-origin|grid-template-(rows|columns))/;

test("self-web.min.css draws every component as self-web.css does", { timeout: 600_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "self-web-bundle-"));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    execFileSync(process.execPath, [join(pkg, "tools", "build.mjs"), join(dir, "dist")]);
    const page = readFileSync(join(pkg, "examples", "components.html"), "utf8");
    mkdirSync(join(dir, "examples"));
    writeFileSync(join(dir, "examples", "bundled.html"), page.replace('href="../self-web.css"', 'href="../dist/self-web.min.css"').replace('href="../themes.css"', 'href="../dist/themes.min.css"'));
    const styles = async (url) => {
      const tab = await browser.newPage();
      await tab.goto(url);
      const count = await tab.evaluate(() => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = 0;
        }
        return document.querySelectorAll("main *").length;
      });
      const keys = await tab.evaluate(() => [...getComputedStyle(document.body)]);
      const out = [];
      for (let from = 0; from < count; from += 2000)
        out.push(
          ...(await tab.evaluate(
            ([from, keys]) => {
              const known = new Set(keys);
              return [...document.querySelectorAll("main *")].slice(from, from + 2000).map((el) => {
                const s = getComputedStyle(el);
                return [keys.map((k) => s.getPropertyValue(k)), [...s].filter((k) => !known.has(k)).map((k) => [k, s.getPropertyValue(k)])];
              });
            },
            [from, keys],
          )).map(([values, own]) => ({ ...Object.fromEntries(keys.map((k, i) => [k, values[i]])), ...Object.fromEntries(own) })),
        );
      await tab.close();
      return out;
    };
    const linked = await styles(pathToFileURL(join(pkg, "examples", "components.html")).href);
    const bundled = await styles(pathToFileURL(join(dir, "examples", "bundled.html")).href);
    assert.equal(bundled.length, linked.length);
    const problems = [];
    linked.forEach((s, i) => {
      for (const [k, v] of Object.entries(s)) if (!LAYOUT.test(k) && bundled[i][k] !== v) problems.push(`element ${i} ${k}: ${bundled[i][k]} ≠ ${v}`);
    });
    assert.deepEqual(problems.slice(0, 20), [], `${problems.length} differences`);
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
