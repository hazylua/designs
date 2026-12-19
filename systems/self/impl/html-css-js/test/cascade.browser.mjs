// Checks in a browser that components.css draws what SELF's resolver resolves: for every axis value and pair of values,
// every state and pair of states, every condition, and every ground a component has a look on, each part's computed
// style under SELF Web's rules, and where it places each component it holds, equals the style its resolved look
// translates to, written inline on a copy of the same markup that SELF Web's rules do not reach.
//
//   pnpm test:browser          (CHROMIUM_PATH=<executable> to use a Chromium already installed)
//
// It needs Playwright's Chromium; the other tests need nothing.
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { definitionFiles } from "../../../tools/definitions.mjs";
import { lookOf } from "../../../tools/resolve.mjs";
import { componentRules, RESET } from "../tools/components.mjs";
import { INITIAL, isTerm } from "../tools/look-css.mjs";
import { markup } from "../tools/markup.mjs";

const pkg = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(pkg, "..", "..");
const defs = new Map(definitionFiles(root, "components").map((d) => [d.name, JSON.parse(readFileSync(join(root, d.file), "utf8"))]));
const icons = JSON.parse(readFileSync(join(root, "icons", "catalog.json"), "utf8"));
const env = { defs, icons };
const grounds = new Set([...defs.values()].flatMap((d) => d.grounds ?? []));
// Longhands whose computed value is a used size, which depends on the layout around the part, not only its rules.
const LAYOUT = new Set(["display", "inline-size", "block-size", "width", "height", "inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end", "top", "bottom", "left", "right", "min-inline-size", "min-block-size", "max-inline-size", "max-block-size"]);

/**
 * Each use of a component the test draws: each axis value and each pair of values of two axes at rest, and each state
 * and each pair of states at the defaults and on each axis value, on each ground the component has a look on.
 */
function uses(def) {
  const axes = def.axes ?? [];
  const states = (def.states ?? []).map((s) => s.state);
  const stateSets = [[], ...states.map((s) => [s]), ...states.flatMap((a, i) => states.slice(i + 1).map((b) => [a, b]))];
  const one = (ax, v) => (ax.per ? { per: { [ax.axis]: v } } : { picks: { [ax.axis]: v } });
  const join = (a, b) => ({ picks: { ...a.picks, ...b.picks }, per: { ...a.per, ...b.per } });
  const singles = [{}];
  for (const ax of axes) for (const v of Object.keys(ax.values)) singles.push(one(ax, v));
  const pairs = [];
  for (const [i, a] of axes.entries()) for (const b of axes.slice(i + 1)) for (const va of Object.keys(a.values)) for (const vb of Object.keys(b.values)) pairs.push(join(one(a, va), one(b, vb)));
  const groundsOn = [undefined, ...new Set(axes.flatMap((ax) => Object.values(ax.values).flatMap((v) => Object.keys(v["on-ground"] ?? {}))))];
  const out = [];
  for (const g of groundsOn) {
    for (const p of singles) for (const st of stateSets) out.push({ ...p, states: st, ground: g });
    for (const p of pairs) out.push({ ...p, states: [], ground: g });
  }
  return out;
}

const BATCH = 40;
const escAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

test("components.css draws every component as its resolved look", { timeout: 900_000 }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "self-web-cascade-"));
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const problems = [];
  try {
    for (const [name, def] of defs) for (const condition of [null, ...(def.conditions ?? [])]) {
      const built = componentRules(def, { grounds });
      const defaults = Object.fromEntries((def.axes ?? []).map((ax) => [ax.axis, ax.default]));
      const cases = uses(def);
      const when = condition?.when ?? {};
      // A page holds a batch of cases: a table's cases at once outgrow a string, and the renderer.
      for (let from = 0; from < cases.length; from += BATCH) {
        const batch = cases.slice(from, from + BATCH);
        const html = batch
          .map((u, i) => {
            const wrap = u.ground ? ` style="--self-ground: ${u.ground.slice(1, -1)}; --self-ground-fill: var(--${u.ground.slice(1, -1)})"` : "";
            const drawn = markup(name, u, env);
            // The same markup, its own parts out of SELF Web's reach, each with its resolved look written inline.
            const look = lookOf(def, { picks: { ...defaults, ...(u.picks ?? {}), ...(u.per ?? {}) }, states: u.states, ground: u.ground ?? "{self-ground-fill}", condition: condition?.condition ?? null });
            const inline = (part) => {
              const css = built.cssOf(look, part);
              // A value that follows another longhand of the part reads it here as it is.
              const own = (v) => v.replace(/@\{([a-z-]+)\}/g, (_, p) => own(css.get(p)?.value ?? INITIAL[p]));
              return `style="${escAttr([...css].filter(([k]) => !isTerm(k)).map(([k, v]) => `${k}: ${own(v.value)}`).join("; "))}"`;
            };
            // A held component keeps its own rules; only where its holder places it is written inline.
            const bare = drawn
              .replace(new RegExp(`data-scope="${name}" data-part="([a-z0-9-]+)"`, "g"), (_, part) => `data-ref="${name}" data-part="${part}" ${inline(part)}`)
              .replace(new RegExp(`data-held="${name}\\.([a-z0-9-]+)"`, "g"), (_, part) => `data-ref-held="${part}" ${inline(part)}`);
            return `<div class="case" data-case="${i}"${wrap}><div class="a">${drawn}</div><div class="b">${bare}</div></div>`;
          })
          .join("\n");
        const page = join(dir, `${name}-${condition?.condition ?? "rest"}-${from}.html`);
        const reset = RESET.replaceAll("[data-scope]", `[data-ref]`);
        // A condition on the container's width is met in a narrower one.
        const width = when["container-below"] !== undefined ? when["container-below"] - 100 : 600;
        writeFileSync(page, `<!doctype html><html lang="en"><head><link rel="stylesheet" href="${pathToFileURL(join(pkg, "self-web.css")).href}"><style>@layer self.components {${reset}} .case{display:grid;gap:8px;inline-size:${width}px}</style></head><body>${html}</body></html>`);
        // A condition on the window's width is met in a narrower window.
        const viewport = when["window-below"] !== undefined ? { viewport: { width: when["window-below"] - 100, height: 800 } } : {};
        const context = await browser.newContext({ ...viewport, ...(when.pointer === "coarse" ? { hasTouch: true, isMobile: true } : {}) });
        const tab = await context.newPage();
        await tab.emulateMedia({ reducedMotion: when["reduced-motion"] ? "reduce" : "no-preference", forcedColors: when["forced-colors"] ? "active" : "none" });
        await tab.goto(pathToFileURL(page).href);
        // Read only the longhands the rules set, for a batch at once: every computed longhand of every part outgrew the
        // renderer for the table.
        const looks = batch.map((u) => lookOf(def, { picks: { ...defaults, ...(u.picks ?? {}), ...(u.per ?? {}) }, states: u.states, ground: u.ground ?? "{self-ground-fill}", condition: condition?.condition ?? null }));
        const props = [...new Set(looks.flatMap((look) => def.anatomy.flatMap((p) => [...built.cssOf(look, p.part).keys()])))].filter((k) => !k.startsWith("--") && !LAYOUT.has(k));
        const found = await tab.evaluate(
          ([scope, count, props]) => {
            const read = (el) => {
              const s = getComputedStyle(el);
              // Longhands only, as the computed style lists them: a shorthand reads back unlike its rule.
              const longhands = new Set([...s]);
              return Object.fromEntries(props.filter((k) => longhands.has(k)).map((k) => [k, s.getPropertyValue(k)]));
            };
            return Array.from({ length: count }, (_, i) => {
              const c = document.querySelector(`.case[data-case="${i}"]`);
              return {
                a: [...c.querySelectorAll(`.a :is([data-scope="${scope}"][data-part], [data-held^="${scope}."])`)].map((el) => ({ part: el.dataset.held?.startsWith(`${scope}.`) ? el.dataset.held.slice(scope.length + 1) : el.dataset.part, style: read(el) })),
                b: [...c.querySelectorAll(`.b :is([data-ref="${scope}"][data-part], [data-ref-held])`)].map((el) => ({ part: el.dataset.refHeld ?? el.dataset.part, style: read(el) })),
              };
            });
          },
          [name, batch.length, props],
        );
        found.forEach(({ a, b }, i) => {
          assert.equal(a.length, b.length, `${name}: both copies have the same parts`);
          a.forEach((el, j) => {
            for (const [prop] of built.cssOf(looks[i], el.part)) {
              if (prop.startsWith("--") || LAYOUT.has(prop)) continue;
              if (el.style[prop] !== b[j].style[prop]) problems.push(`${name}${condition ? ` (${condition.condition})` : ""} ${JSON.stringify(batch[i])} ${el.part} ${prop}: ${el.style[prop]} ≠ ${b[j].style[prop]}`);
            }
          });
        });
        await context.close();
      }
    }
  } finally {
    await browser.close();
    rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(problems.slice(0, 60), [], `${problems.length} differences`);
});
