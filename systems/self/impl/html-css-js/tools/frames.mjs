// What a frame pattern needs that its looks cannot say yet, for SELF Web's components.css. Tooling, not part of the
// definition: plain Node 20 or later, no dependencies.
//
// components.css draws every pattern with parts as it draws a component (components.mjs, patternAsDef). A frame is a
// whole screen, and some of what makes it one is not a look: the window's height, the safe areas around a phone's
// notch and home indicator, a part shown on one side of the window cut only, the Sidebar as a Drawer and the Tab bar
// fixed to the bottom edge. Those are written here, by pattern, after every component and pattern, and listed in the
// README's "Frames".

const part = (scope, name) => `[data-scope="${scope}"][data-part="${name}"]`;
const held = (scope, name) => `[data-held="${scope}.${name}"]`;

/** The window cut a frame's rules follow: its first window-below condition. */
const cutOf = (def) => {
  const c = (def.conditions ?? []).find((x) => x.when["window-below"] !== undefined);
  if (!c) throw new Error(`${def.name}: SELF Web draws a frame's mechanics at its window cut, and it has none`);
  return c.when["window-below"];
};

/** Rules a frame's looks cannot say yet, by pattern name: each takes the pattern and returns CSS in the layer. */
const MECHANICS = {
  "workbench-frame": (def) => {
    const s = def.name;
    const cut = cutOf(def);
    const p = (n) => `:where(${part(s, n)})`;
    const h = (n) => `:where(${held(s, n)})`;
    // The Drawer's close button is the one in the Sidebar's head that hides its popover.
    const close = `:where(${held(s, "sidebar")} [popovertargetaction="hide"])`;
    const hs = (state) => `:where(${held(s, "sidebar")}${state})`;
    return `  /* workbench-frame: what its looks cannot say yet */
  /* The frame fills the window edge to edge; the browser's 8px around the body would frame it in the ground. */
  :where(body:has(> ${part(s, "frame")})) {
    margin: 0;
  }
  /* The window's height, so the content scrolls alone beside the Sidebar; clear of a phone's notch at the sides
     (viewport-fit=cover). */
  ${p("frame")} {
    block-size: 100dvh;
    padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  }
  /* A scrollbar that comes and goes never moves the content (STYLES.md, Nothing shifts). */
  ${p("main")} {
    scrollbar-gutter: stable;
  }
  /* The Sidebar is a popover, so the Tab bar's More opens it as a Drawer with no script: Escape and a press outside
     close it. Above the cut it sits in the frame. */
  ${h("sidebar")} {
    position: static;
    inset: auto;
    margin: 0;
    overflow: visible;
  }
  ${close},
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
    ${hs(":not(:popover-open)")} {
      display: none;
    }
    /* The Sidebar hides itself under the cut; opened as the Drawer, it shows. */
    ${hs(":popover-open")} {
      --sidebar-container-visibility: visible;
      visibility: visible;
      display: flex;
      position: fixed;
      inset: 0 0 0 auto;
      inline-size: min(400px, 100%);
      block-size: 100dvh;
      padding-block-end: env(safe-area-inset-bottom);
      padding-inline-end: env(safe-area-inset-right);
      border-inline-end-width: 0;
      border-inline-start: 1px solid var(--color-border);
      box-shadow: var(--shadow-pop);
    }
    ${hs(":popover-open")} > :where(${part("sidebar", "panel")}) {
      inline-size: 100%;
    }
    ${h("sidebar")}::backdrop {
      background-color: var(--color-scrim);
    }
    ${close} {
      display: inline-flex;
    }
    /* In the Drawer, the close button sits at the head's inline-end. */
    ${hs(":popover-open")} :where(${part("sidebar", "head")}) {
      justify-content: space-between;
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
  "sign-in-prompt": (def) => {
    const s = def.name;
    const p = (n) => `:where(${part(s, n)})`;
    return `  /* sign-in-prompt: what its looks cannot say yet */
  :where(body:has(> ${part(s, "screen")})) {
    margin: 0;
  }
  /* The window's height, so the status line sits at its foot; clear of a phone's notch and home indicator. */
  ${p("screen")} {
    min-block-size: 100dvh;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
  }`;
  },
};

/** The rules of every frame that has some, in the definition's order. */
export function frameMechanics(patterns) {
  return patterns
    .filter((p) => MECHANICS[p.name])
    .map((p) => MECHANICS[p.name](p))
    .join("\n\n");
}
