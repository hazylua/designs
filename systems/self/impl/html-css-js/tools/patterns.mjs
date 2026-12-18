// SELF's frames as CSS rules, for SELF Web's patterns.css. Tooling, not part of the definition: plain Node 20 or later,
// no dependencies.
//
// A frame pattern is drawn as a component is (components.mjs): its parts by data-scope="<pattern>" and
// data-part="<part>", its base, then each condition. A component it holds is that component's own outermost part with
// data-held="<pattern>.<part>", as in a component.
//
// What a frame needs that a look cannot say yet is written here, by pattern, and listed in the README's "Not drawn
// yet": the window's height, the safe areas around a phone's notch and home indicator, a part shown only on one side
// of the window cut, the sidebar as a Drawer, and the Tab bar fixed to the bottom edge.
import { componentCss, componentRules } from "./components.mjs";

/** The window cut a frame's mechanics follow: the first window-below condition of the pattern. */
const cutOf = (def) => {
  const c = (def.conditions ?? []).find((x) => x.when["window-below"] !== undefined);
  if (!c) throw new Error(`${def.name}: SELF Web draws a frame's mechanics at its window cut, and it has none`);
  return c.when["window-below"];
};
const part = (scope, name) => `[data-scope="${scope}"][data-part="${name}"]`;
const held = (scope, name) => `[data-held="${scope}.${name}"]`;

/** Rules a frame's looks cannot say yet, by pattern name. Each receives the pattern and returns CSS in the layer. A
 * frame with none here is drawn from its looks alone. */
const MECHANICS = {
  "workbench-frame": (def) => {
    const s = def.name;
    const cut = cutOf(def);
    const p = (n) => `:where(${part(s, n)})`;
    const h = (n) => `:where(${held(s, n)})`;
    return `  /* workbench-frame: what its looks cannot say yet */
  /* The frame fills the window edge to edge; the browser's 8px around the body would frame it in the ground. */
  :where(body:has(> ${part(s, "frame")})) {
    margin: 0;
  }
  /* The window's height, so the content scrolls alone beside the sidebar; clear of a phone's notch at the sides
     (viewport-fit=cover). */
  ${p("frame")} {
    block-size: 100dvh;
    padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  }
  /* A scrollbar that comes and goes never moves the content (STYLES.md, Nothing shifts). */
  ${p("main")} {
    scrollbar-gutter: stable;
  }
  /* The sidebar is a popover, so the Tab bar's More opens it as a Drawer with no script: Escape and a press outside
     close it. Above the cut it sits in the frame. */
  ${p("sidebar")} {
    position: static;
    inset: auto;
    block-size: auto;
    margin: 0;
    overflow-y: auto;
  }
  ${p("nav-group")} > form,
  ${p("foot-nav")} > form {
    display: contents;
  }
  ${h("close")},
  ${p("phone-bar")},
  ${h("tab-bar")} {
    display: none;
  }
  @media (width < ${cut}px) {
    ${p("frame")} {
      block-size: auto;
      min-block-size: 100dvh;
    }
    /* SELF's Drawer: at the inline-end edge over the scrim, 400 wide or the window's width, scrolling inside. */
    ${p("sidebar")}:not(:popover-open) {
      display: none;
    }
    ${p("sidebar")}:popover-open {
      position: fixed;
      inset: 0 0 0 auto;
      inline-size: min(400px, 100%);
      block-size: 100dvh;
      padding-block-end: calc(var(--size-space) * 4 + env(safe-area-inset-bottom));
      padding-inline-end: calc(var(--size-space) * 2 + env(safe-area-inset-right));
      border-inline-end-width: 0;
      border-inline-start: 1px solid var(--color-border);
      box-shadow: var(--shadow-pop);
    }
    ${p("sidebar")}::backdrop {
      background-color: var(--color-scrim);
    }
    ${h("close")} {
      display: inline-flex;
    }
    /* The bar scrolls away with the page: the Tab bar is the fixed edge. */
    ${p("phone-bar")} {
      display: flex;
      padding-block-start: calc(var(--size-space) * 2 + env(safe-area-inset-top));
    }
    /* Room under the last view for the Tab bar, and the phone's home indicator under it. */
    ${p("main")} {
      padding-block-end: calc(var(--size-space) * 20 + env(safe-area-inset-bottom));
    }
    ${h("tab-bar")} {
      display: flex;
      position: fixed;
      inset-inline: 0;
      inset-block-end: 0;
      z-index: 1;
      padding-block-end: env(safe-area-inset-bottom);
      padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
    }
  }`;
  },
  "sign-in": (def) => {
    const s = def.name;
    const p = (n) => `:where(${part(s, n)})`;
    return `  /* sign-in: what its looks cannot say yet */
  :where(body:has(> ${part(s, "screen")})) {
    margin: 0;
  }
  ${p("screen")} {
    min-block-size: 100dvh;
  }
  /* The panel is the screen's only region: roomy, its title at the title step, its one action the panel's width and
     taller than a form's usual button. */
  ${p("card")} > :where([data-scope="panel"][data-part="container"]) {
    --panel-head-padding-block-end: var(--size-space-block);
    --panel-body-padding-inline: var(--size-space-section);
    --panel-body-padding-block-end: var(--size-space-section);
  }
  ${p("card")} > :where([data-scope="panel"]) > :where([data-scope="panel"][data-part="head"]) {
    padding: var(--size-space-section) var(--size-space-section) var(--size-space-block);
  }
  ${p("card")} :where([data-scope="panel"][data-part="title"]) {
    font-size: var(--size-type-title);
  }
  ${p("card")} :where(form [data-scope="button"][data-part="container"][type="submit"]) {
    inline-size: 100%;
    block-size: 40px;
  }`;
  },
};

/** patterns.css: every frame pattern, its looks and then its mechanics. */
export function patternsCss(defs, header) {
  const frames = defs.filter((d) => d.kind === "frame" && d.anatomy?.length);
  const grounds = new Set(frames.flatMap((d) => d.grounds ?? []));
  const bodies = [];
  for (const def of frames) {
    const { css, held: h } = componentCss(def, componentRules(def, { grounds }));
    const mechanics = MECHANICS[def.name];
    bodies.push([`  /* ${def.name} */`, css, h && `  /* ${def.name}: where it places what it holds */\n${h}`, mechanics?.(def)].filter(Boolean).join("\n"));
  }
  return `${header}/* Each frame by data-scope="<pattern>" and data-part="<part>"; a component it holds carries data-held="<pattern>.<part>". */\n\n@layer self.patterns {\n${bodies.join("\n\n")}\n}\n`;
}
