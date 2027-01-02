import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { layered } from "../impl/html-css-js/tools/gallery.mjs";
import { markup } from "../impl/html-css-js/tools/markup.mjs";
import { definitionFiles } from "./definitions.mjs";
import { artNames, artRootProperties, loadDrawings } from "./drawings.mjs";
import { exampleFor, filledIn, gapsOf } from "./example-reader.mjs";
import { composeWordmark, loadWordmark, wordmarkSvg } from "./wordmark.mjs";

const drawing = loadWordmark();
export const wordmark = (name) => wordmarkSvg(`://${name}`, drawing);

export const compose = (address) => composeWordmark(address, drawing);

export const messages = {
  "example.action": "Deploy",
  "example.host": "api-gateway",
  "example.label": "p95 latency",
  "example.value": "182 ms",
  "example.title": "Deployments",
  "example.status": "Connected",
  "example.sentence": "The rollout paused at 40 percent.",
  "example.link": "View the run",
  "example.neutral": "Queued",
  "example.tone.success": "Healthy",
  "example.tone.warning": "Degraded",
  "example.tone.danger": "Failing",
  "example.notice": "Rollout paused",
  "example.bubble": "Scale it down to four nodes.",
  "example.menu.first": "Restart",
  "example.menu.second": "Roll back",
  "example.confirm": "Roll back?",
  "example.enter": "Point at the card to play",
};

const tone = (name) => name.replace(/^color-/, "");
const controls = (t) => `<span class="ex-row"><span class="ex-button">${t("example.action")}</span><span class="ex-field mono">${t("example.host")}</span></span>`;
const reading = (t, style = "") => `<span class="ex-sheet ex-reading"${style ? ` style="${style}"` : ""}><span class="ex-label">${t("example.label")}</span><span class="mono">${t("example.value")}</span></span>`;
const sheet = (t) => `<span class="ex-ground"><span class="ex-sheet">${t("example.sentence")}</span></span>`;
const notice = (t, color) => `<span class="ex-notice" style="--tone:var(--${color})">${t("example.notice")}</span>`;
const band = (t, shadow) => `<span class="ex-stack"><span class="ex-band ex-band--over" style="box-shadow:var(--${shadow})">${t("example.title")}</span><span class="ex-stack__body">${t("example.sentence")}</span></span>`;
const footer = (t, shadow) => `<span class="ex-stack"><span class="ex-stack__body">${t("example.sentence")}</span><span class="ex-band ex-band--over" style="box-shadow:var(--${shadow})">${t("example.status")}</span></span>`;
const menu = (t, shadow) => `<span class="ex-ground ex-ground--room"><span class="ex-menu" style="box-shadow:var(--${shadow})"><span>${t("example.menu.first")}</span><span>${t("example.menu.second")}</span></span></span>`;
const enter = (t, duration, easing) => `<span class="ex-enter-track"><span class="ex-enter" style="transition-duration:var(--${duration});transition-timing-function:var(--${easing})">${t("example.enter")}</span></span>`;

export const rules = [
  { match: ["color-bg", "color-surface"], html: ({ t }) => sheet(t) },
  { match: "color-surface-*", html: ({ name, t }) => `<span class="ex-sheet ex-sheet--flush"><span class="ex-band" style="background:var(--${name})">${t("example.title")}</span><span class="ex-row ex-row--pad"><span class="ex-chip" style="color:var(--color-text);background:var(--${name})">${t("example.neutral")}</span></span></span>` },
  { match: "color-border", html: ({ t }) => `<span class="ex-sheet ex-sheet--flush"><span class="ex-line">${t("example.label")}</span><span class="ex-line">${t("example.status")}</span></span>` },
  { match: "color-border-*", html: ({ name, t }) => `<span class="ex-field mono" style="border-color:var(--${name})">${t("example.host")}</span>` },
  { match: "color-text*", html: ({ t }) => reading(t) },

  { match: "color-accent*", html: ({ t }) => `<span class="ex-row"><span class="ex-button">${t("example.action")}</span><span class="ex-link">${t("example.link")}</span></span>` },
  { match: ["color-success", "color-warning", "color-danger"], html: ({ name, t }) => `<span class="ex-row"><span class="ex-chip" style="--tone:var(--${name})">${t(`example.tone.${tone(name)}`)}</span></span>${notice(t, name)}` },

  { match: "color-brand-*", html: () => wordmark("self") },
  { match: "color-series-*", html: () => `<span class="ex-bars">${[55, 80, 40, 95, 65, 30].map((h, i) => `<span style="block-size:${h}%;background:var(--color-series-${i + 1})"></span>`).join("")}</span>` },
  { match: "color-scrim", html: ({ t }) => `<span class="ex-scrimmed"><span class="ex-sheet">${t("example.sentence")}</span><span class="ex-scrim"></span><span class="ex-dialog">${t("example.confirm")}</span></span>` },
  { match: "color-shadow-pop", html: ({ t }) => menu(t, "shadow-pop") },
  { match: ["color-shadow-modal", "shadow-modal"], html: ({ t }) => menu(t, "shadow-modal") },

  { match: "shadow-*-up", html: ({ name, t }) => footer(t, name) },
  { match: ["shadow-pop", "shadow-*-pop"], html: ({ name, t }) => menu(t, name) },
  { match: "shadow-*", html: ({ name, t }) => band(t, name) },

  { match: "font-mono", html: ({ t }) => reading(t) },
  { match: "font-*", html: ({ name, t }) => `<span class="ex-sheet" style="font-family:var(--${name})">${t("example.sentence")}</span>` },
  { match: "size-type-*", html: ({ name, t }) => reading(t, `font-size:var(--${name})`) },

  { match: "size-wordmark-*", html: ({ name }) => wordmark("self").replace("<svg", `<svg style="block-size:var(--${name});inline-size:auto"`) },
  { match: "size-space", html: () => `<span class="ex-steps">${[1, 2, 3, 4, 6, 8].map((n) => `<span style="inline-size:calc(var(--size-space) * ${n});block-size:calc(var(--size-space) * ${n})"></span>`).join("")}</span>` },
  { match: "size-radius-card", html: ({ t }) => sheet(t) },
  { match: "size-radius-bubble", html: ({ t }) => `<span class="ex-bubble">${t("example.bubble")}</span>` },
  { match: ["size-radius-*", "size-control-*"], html: ({ t }) => controls(t) },
  { match: "size-target-*", html: ({ name, t }) => `<span class="ex-target" style="min-inline-size:var(--${name});min-block-size:var(--${name})"><span class="ex-button">${t("example.action")}</span></span>` },
  { match: ["size-rail*", "size-notice-*"], html: ({ t }) => notice(t, "color-warning") },

  { match: "opacity-disabled", html: ({ name, t }) => `<span class="ex-row"><span class="ex-button" style="opacity:var(--${name})">${t("example.action")}</span></span>` },
  { match: "opacity-*", html: ({ name, t }) => `<span style="display:block;opacity:var(--${name})">${reading(t)}</span>` },
  { match: "duration-*", html: ({ name, t }) => enter(t, name, "ease-enter") },
  { match: "ease-*", html: ({ name, t }) => enter(t, "duration-enter", name) },
];

export const css = `${artRootProperties(artNames(loadDrawings(fileURLToPath(new URL("..", import.meta.url)))))}
.ex-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-inline-size:0}
.ex-row--pad{padding:8px}
.ex-ground{display:block;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--size-radius-ctl);padding:8px}
.ex-ground--room{padding:8px 8px 16px}
.ex-sheet{display:block;background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border);border-radius:var(--size-radius-card);padding:8px;font-size:var(--size-type-small);line-height:var(--line-height-type-small);overflow-wrap:anywhere}
.ex-sheet--flush{padding:0;overflow:hidden}
.ex-reading{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px;line-height:1}
.ex-label{color:var(--color-text-muted);font-size:.857em}
.ex-reading .mono{font-size:1em}
.ex-line{display:block;padding:6px 8px;line-height:1}
.ex-line + .ex-line{border-block-start:1px solid var(--color-border)}
.ex-band{display:block;background:var(--color-surface-2);color:var(--color-text);padding:6px 8px;font-size:var(--size-type-meta);font-weight:600;line-height:1}
.ex-band--over{position:relative;z-index:1;background:var(--color-surface)}
.ex-stack{display:block;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--size-radius-ctl);overflow:hidden}
.ex-stack + .ex-stack{margin-block-start:8px}
.ex-stack__body{display:block;padding:8px;color:var(--color-text);font-size:var(--size-type-small);line-height:var(--line-height-type-small)}
.ex-button{display:inline-flex;align-items:center;block-size:var(--size-control-h);padding-inline:12px;background:var(--color-accent);color:var(--color-accent-contrast);border:1px solid transparent;border-radius:var(--size-radius-ctl);font-size:var(--size-type-body);font-weight:600;line-height:1;cursor:default;transition:background var(--duration-fast)}
.ex-button:hover{background:var(--color-accent-hover)}
.ex-field{display:inline-flex;align-items:center;block-size:var(--size-control-h);padding-inline:8px;background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border-strong);border-radius:var(--size-radius-ctl);line-height:1}
.ex-link{color:var(--color-accent);font-size:var(--size-type-small);text-decoration:underline;line-height:1}
.ex-chip{display:inline-flex;align-items:center;justify-content:center;padding:4px 8px;border-radius:var(--size-radius-ctl);font-size:var(--size-type-meta);font-weight:600;line-height:1;color:var(--tone);background:color-mix(in srgb,var(--tone) 12%,var(--color-surface))}
.ex-notice{position:relative;display:block;margin-block-start:8px;background:color-mix(in srgb,var(--tone) 12%,var(--color-surface));color:var(--color-text);border:1px solid var(--color-border);border-radius:var(--size-radius-card);padding:8px;padding-inline-start:var(--size-notice-start);font-size:var(--size-type-small);line-height:1;overflow:hidden}
.example > .ex-notice:first-child{margin-block-start:0}
.ex-notice::before{content:"";position:absolute;inset-block:0;inset-inline-start:0;inline-size:var(--size-rail-edge);background:var(--tone)}
.ex-notice::after{content:"";position:absolute;inset-block:6px;inset-inline-start:12px;inline-size:var(--size-rail-bar);border-radius:var(--size-rail-bar);background:var(--tone)}
.ex-bars{display:flex;align-items:flex-end;gap:4px;block-size:56px;padding:6px 8px 0;background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--size-radius-ctl)}
.ex-bars span{flex:1;min-inline-size:0}
.ex-scrimmed{position:relative;display:grid;place-items:center}
.ex-scrimmed > *{grid-area:1 / 1}
.ex-scrimmed .ex-sheet{inline-size:100%}
.ex-scrim{inline-size:100%;block-size:100%;background:var(--color-scrim);border-radius:var(--size-radius-card)}
.ex-dialog{background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border);border-radius:var(--size-radius-card);box-shadow:var(--shadow-modal);padding:6px 8px;font-size:var(--size-type-small);font-weight:600;line-height:1}
.ex-menu{display:inline-grid;background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border);border-radius:var(--size-radius-ctl);font-size:var(--size-type-small);line-height:1}
.ex-menu span{padding:6px 8px}
.ex-menu span + span{border-block-start:1px solid var(--color-border)}
.ex-steps{display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px}
.ex-steps span{background:var(--color-text)}
.ex-bubble{display:inline-block;background:var(--color-surface-2);color:var(--color-text);border-radius:var(--size-radius-bubble);padding:8px 12px;font-size:var(--size-type-small);line-height:var(--line-height-type-small)}
.ex-target{display:inline-grid;place-items:center;outline:1px dotted var(--color-border-strong);outline-offset:-1px}
.ex-enter-track{display:block;background:var(--color-bg);border:1px solid var(--color-border);border-radius:var(--size-radius-ctl);padding:8px}
.ex-enter{display:block;background:var(--color-surface);color:var(--color-text);border:1px solid var(--color-border);border-radius:var(--size-radius-card);padding:8px;font-size:var(--size-type-small);line-height:1;opacity:.25;transform:translateY(6px);transition-property:opacity,transform}
.token:hover .ex-enter,.token:focus .ex-enter,.token:focus-within .ex-enter{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.ex-enter{transition-duration:1ms!important}}
`;

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => JSON.parse(readFileSync(join(root, file), "utf8"));
const defs = new Map(definitionFiles(root, "components").map((d) => [d.name, read(d.file)]));
const env = { defs, icons: read("icons/catalog.json"), wordmark: drawing };

export const component = {
  stylesheets: ["impl/html-css-js/fonts.css", "impl/html-css-js/components.css", "impl/html-css-js/drawings.css"],
  fonts: [...readFileSync(join(root, "impl/html-css-js/fonts.css"), "utf8").matchAll(/url\("([^"]+-latin-[^"]+)"\)/g)].map((m) => `impl/html-css-js/${m[1]}`).filter((file) => !file.includes("-latin-ext-")),
  html: (name, use) => markup(name, use, env),
  showing(name, choice) {
    const def = defs.get(name);
    const example = exampleFor(def, choice);
    const compares = def.axes.some((ax) => !ax.per);
    const opens = (name) => Object.values(def.states.find((s) => s.state === name)?.look ?? {}).some((look) => look.visible === true);
    const use = { ...example, states: example.states.filter((s) => s === choice.state || (compares && opens(s))) };
    return gapsOf(def, use, defs, env.icons).length ? filledIn(def, use) : use;
  },
  layer: (name) => layered(defs.get(name)),
};
