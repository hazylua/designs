// Checks in a browser that the bundle tools/build.mjs writes draws exactly what self-web.css does: the component page,
// linked to each in turn, has the same computed style on every element.
//
//   pnpm test:browser          (CHROMIUM_PATH=<executable> to use a Chromium already installed)
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Longhands whose computed value is a used size (a grid's tracks too), which depends on whether a font arrived in time
// for that load (font-display: optional), not on the rules.
const LAYOUT = /^(display|inline-size|block-size|width|height|inset-|top|bottom|left|right|min-|max-|perspective-origin|transform-origin|grid-template-(rows|columns))/;

test("self-web.min.css draws every component as self-web.css does", { timeout: 600_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "self-web-bundle-"));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    execFileSync(process.execPath, [join(pkg, "tools", "build.mjs"), join(dir, "dist")]);
    const page = readFileSync(join(pkg, "examples", "components.html"), "utf8");
    mkdirSync(join(dir, "examples"));
    writeFileSync(join(dir, "examples", "bundled.html"), page.replace('href="../self-web.css"', 'href="../dist/self-web.min.css"'));
    const styles = async (url) => {
      const tab = await browser.newPage();
      await tab.goto(url);
      // A running animation is read where it stands, so every one is held at its start.
      const count = await tab.evaluate(() => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = 0;
        }
        return document.querySelectorAll("main *").length;
      });
      // Read in slices: every longhand of every element of the page at once outgrows the renderer. Each element comes
      // back as its values alone, in the order of one list of longhands, so a slice is a fraction of the size of
      // objects keyed by name.
      const keys = await tab.evaluate(() => [...getComputedStyle(document.body)]);
      const out = [];
      for (let from = 0; from < count; from += 2000)
        out.push(
          ...(await tab.evaluate(
            ([from, keys]) => {
              const known = new Set(keys);
              return [...document.querySelectorAll("main *")].slice(from, from + 2000).map((el) => {
                const s = getComputedStyle(el);
                // Custom properties a component sets on its own parts are read by name, as they come.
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
