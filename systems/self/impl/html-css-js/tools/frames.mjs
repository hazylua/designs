const part = (scope, name) => `[data-scope="${scope}"][data-part="${name}"]`;
const held = (scope, name) => `[data-held="${scope}.${name}"]`;

const cutOf = (def) => {
  const c = (def.conditions ?? []).find((x) => x.when["window-below"] !== undefined);
  if (!c) throw new Error(`${def.name}: SELF Web draws a frame's mechanics at its window cut, and it has none`);
  return c.when["window-below"];
};

const MECHANICS = {
  "workbench-frame": (def) => {
    const s = def.name;
    const cut = cutOf(def);
    const p = (n) => `:where(${part(s, n)})`;
    const h = (n) => `:where(${held(s, n)})`;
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
  :where(${part(s, "main")}:has([data-scope="page"][data-part="container"]:not([data-look="panels"]))) {
    background-color: var(--color-surface);
  }
  /* The Sidebar is a popover, so the Tab bar's More opens it as a Drawer with no script: Escape and a press outside
     close it. Above the cut it sits in the frame. */
  ${h("sidebar")} {
    position: relative;
    z-index: 1;
    inset: auto;
    margin: 0;
    overflow: visible;
  }
  ${h("sidebar")} :where(${part("tool-icon", "container")}) {
    flex: 1;
    justify-content: flex-end;
  }
  ${h("sidebar")} :where(${part("sidebar", "head")}:has(${part("tool-icon", "container")})) {
    gap: 0;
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
    /* A Drawer has its own edge and shadow. */
    ${h("sidebar")} > :where(${part("sidebar", "edge")}, ${part("sidebar", "shadow")}) {
      display: none;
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
      gap: calc(var(--size-space) * 2);
    }
    /* The bar scrolls away with the page: the Tab bar is the fixed edge. */
    ${p("phone-bar")} {
      display: flex;
      padding-block-start: calc(var(--size-space) * 2 + env(safe-area-inset-top));
    }
    /* Room under the last view for the Tab bar, and the phone's home indicator under it. */
    ${p("main")} {
      padding-block-end: calc(var(--size-space) * 14 + env(safe-area-inset-bottom));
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
  "index-frame": (def) => {
    const s = def.name;
    const cut = cutOf(def);
    const p = (n) => `:where(${part(s, n)})`;
    const h = (n) => `:where(${held(s, n)})`;
    return `  /* index-frame: what its looks cannot say yet */
  :where(body:has(> ${part(s, "frame")})) {
    margin: 0;
  }
  ${p("frame")} {
    min-block-size: 100dvh;
    block-size: auto;
    padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  }
  /* The page scrolls and the sidebar stays. Its edge lies over the islands' lines. */
  ${h("sidebar")} {
    position: sticky;
    z-index: 1;
    inset-block-start: 0;
    align-self: flex-start;
    block-size: 100dvh;
  }
  ${p("phone-bar")} {
    display: none;
  }
  @media (width < ${cut}px) {
    ${p("phone-bar")} {
      display: flex;
    }
  }`;
  },
  "sign-in": (def) => {
    const s = def.name;
    const p = (n) => `:where(${part(s, n)})`;
    const h = (n) => `:where(${held(s, n)})`;
    return `  /* sign-in: what its looks cannot say yet */
  :where(body:has(> ${part(s, "screen")})) {
    margin: 0;
  }
  ${p("screen")} {
    min-block-size: 100dvh;
  }
  ${p("identity")}, ${p("identity")} > :where(h1), ${h("wordmark")} {
    min-inline-size: 0;
    max-inline-size: 100%;
  }
  ${p("identity")} > :where(h1) {
    display: flex;
    margin: 0;
  }
  ${h("wordmark")} > :where([data-scope="wordmark"][data-part="mark"]) {
    flex: 0 1 auto;
    min-inline-size: 0;
    max-inline-size: 100%;
  }
  ${h("action")} {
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

export function frameMechanics(patterns) {
  return patterns
    .filter((p) => MECHANICS[p.name])
    .map((p) => MECHANICS[p.name](p))
    .join("\n\n");
}
