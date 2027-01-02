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
    writeFileSync(join(dir, "examples", "bundled.html"), page.replace('href="../self-web.css"', 'href="../dist/self-web.min.css"').replace('href="../themes.css"', 'href="../dist/themes.min.css"').replace('href="../drawings.css"', 'href="../dist/drawings.min.css"'));
    const open = async (url) => {
      const tab = await browser.newPage();
      await tab.goto(url);
      await tab.evaluate((layout) => {
        for (const a of document.getAnimations()) {
          a.pause();
          a.currentTime = 0;
        }
        window.all = [...document.querySelectorAll("main *")];
        const skip = new RegExp(layout);
        window.look = (el) => {
          const s = getComputedStyle(el);
          return [...s].filter((k) => !skip.test(k)).sort().map((k) => [k, s.getPropertyValue(k)]);
        };
      }, LAYOUT.source);
      return tab;
    };
    // The page compares a digest of each element's styles: the styles themselves take gigabytes.
    const digests = (tab) =>
      tab.evaluate(async () => {
        const text = new TextEncoder();
        const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
        const out = [];
        for (const el of window.all) out.push(hex(await crypto.subtle.digest("SHA-256", text.encode(JSON.stringify(window.look(el))))));
        return out;
      });
    const tabs = await Promise.all([pathToFileURL(join(pkg, "examples", "components.html")).href, pathToFileURL(join(dir, "examples", "bundled.html")).href].map(open));
    const [linked, bundled] = await Promise.all(tabs.map(digests));
    assert.equal(bundled.length, linked.length);
    const differ = linked.flatMap((d, i) => (bundled[i] === d ? [] : [i]));
    const problems = [];
    for (const i of differ.slice(0, 20)) {
      const [want, got] = await Promise.all(tabs.map((t) => t.evaluate((i) => window.look(window.all[i]), i)));
      const found = Object.fromEntries(got);
      for (const [k, v] of want) if (found[k] !== v) problems.push(`element ${i} ${k}: ${found[k]} ≠ ${v}`);
    }
    assert.equal(differ.length, 0, `${differ.length} elements differ:\n${problems.slice(0, 20).join("\n")}`);
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
