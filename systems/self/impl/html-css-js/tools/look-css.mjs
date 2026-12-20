// One resolved part look in CSS, as longhand declarations, for SELF Web's components.css. Tooling, not part of the
// definition: plain Node 20 or later, no dependencies.
//
// The translation follows the preview's (tools/preview.mjs, boxCss and textCss at the repository's root), which draws
// the same looks as still pictures, with two differences a live page needs: every value is a longhand, so a state or
// an axis value can change one property without restating the others, and each longhand records the look properties
// it came from, so a rule writes only what its own look changes.
//
// A value one look property gives where another, narrower one does not (a border's width where a side has none of its
// own, a type step's line height where the text is a paragraph) is a term: a custom property named --<name>, which the
// part never carries, read by its longhands as @{--<name>}. The generator writes a term where it changes and a
// longhand where its own property does, so a later change to the broad property never undoes an earlier change to the
// narrow one. A longhand that only reads a term is written at rest alone (its `from` is empty); at rest `ctx.has`
// also counts the properties any of the component's looks give the part, so the longhand is there to read the term
// when a later look gives it.
//
// Two kinds of placeholder reach here from the generator, written as token references so the resolver leaves them be:
// {self-var-<name>}, a component's var (a value its axis values set), and {self-ground-fill}, the color of the ground
// under the part. Both become custom properties.

/** A token reference's custom property: {color-bg} is var(--color-bg); a component's var is var(--<scope>-<name>). */
export function refCss(v, scope) {
  const name = v.slice(1, -1);
  if (name.startsWith("self-var-")) return `var(--${scope}-${name.slice("self-var-".length)})`;
  return `var(--${name})`;
}
const isRef = (v) => typeof v === "string" && /^\{[^{}]+\}$/.test(v);
const pct = (n) => `${Math.round(n * 10000) / 100}%`;

/** A length: a number in px, a dimension, a token, or auto. */
export function lenCss(v, scope) {
  if (typeof v === "number") return v === 0 ? "0" : `${v}px`;
  if (v === "auto") return "auto";
  if (v && typeof v === "object" && v.unit) return `${v.value}${v.unit}`;
  if (isRef(v)) return refCss(v, scope);
  throw new Error(`not a length: ${JSON.stringify(v)}`);
}

/** A color: a token, transparent, the current color, a mix of two, or one at an alpha. */
export function colorCss(v, scope) {
  if (v === undefined || v === "transparent") return "transparent";
  if (v === "current") return "currentColor";
  if (isRef(v)) return refCss(v, scope);
  if (typeof v === "string" && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(v)) return v;
  if (v?.mix) return `color-mix(in srgb, ${colorCss(v.mix[0], scope)}, ${colorCss(v.mix[1], scope)} ${pct(v.mix[2])})`;
  if (v?.alpha) return `color-mix(in srgb, ${colorCss(v.alpha[0], scope)} ${pct(v.alpha[1])}, transparent)`;
  throw new Error(`not a color: ${JSON.stringify(v)}`);
}

const durationCss = (v, scope) => (typeof v === "number" ? `${v}ms` : refCss(v, scope));
const FLEX = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch", baseline: "baseline", "space-between": "space-between" };
const SIDES = ["block-start", "block-end", "inline-start", "inline-end"];
const CORNERS = { "start-start": "border-start-start-radius", "start-end": "border-start-end-radius", "end-start": "border-end-start-radius", "end-end": "border-end-end-radius" };
const radiusCss = (r, scope) => (r === "full" ? "9999px" : lenCss(r, scope));

/**
 * The value CSS gives each longhand this translation writes when no look sets it: what a part takes when a state that
 * set it is no longer real. Every longhand a part can write has one.
 */
export const INITIAL = {
  display: "flex",
  position: "relative",
  "flex-direction": "row",
  "align-items": "normal",
  "justify-content": "normal",
  "align-self": "auto",
  "flex-wrap": "nowrap",
  flex: "none",
  "min-inline-size": "auto",
  "min-block-size": "auto",
  "max-inline-size": "none",
  "max-block-size": "none",
  "inline-size": "auto",
  "block-size": "auto",
  overflow: "visible",
  "overflow-x": "visible",
  "overflow-y": "visible",
  "font-size": "inherit",
  gap: "normal",
  "padding-block-start": "0",
  "padding-block-end": "0",
  "padding-inline-start": "0",
  "padding-inline-end": "0",
  "inset-block-start": "auto",
  "inset-block-end": "auto",
  "inset-inline-start": "auto",
  "inset-inline-end": "auto",
  "margin-block-start": "0",
  "z-index": "auto",
  "border-radius": "0",
  "border-start-start-radius": "0",
  "border-start-end-radius": "0",
  "border-end-start-radius": "0",
  "border-end-end-radius": "0",
  "background-color": "transparent",
  "background-image": "none",
  "background-size": "auto",
  "background-repeat": "repeat",
  "background-position": "0 0",
  "background-origin": "padding-box",
  "background-clip": "border-box",
  color: "inherit",
  "border-block-start-width": "0",
  "border-block-end-width": "0",
  "border-inline-start-width": "0",
  "border-inline-end-width": "0",
  "border-block-start-style": "none",
  "border-block-end-style": "none",
  "border-inline-start-style": "none",
  "border-inline-end-style": "none",
  "border-block-start-color": "currentColor",
  "border-block-end-color": "currentColor",
  "border-inline-start-color": "currentColor",
  "border-inline-end-color": "currentColor",
  "outline-width": "0",
  "outline-style": "none",
  "outline-color": "currentColor",
  "outline-offset": "0",
  opacity: "1",
  "box-shadow": "none",
  cursor: "auto",
  "transition-property": "none",
  "transition-duration": "0s",
  animation: "none",
  visibility: "inherit",
  "clip-path": "none",
  "grid-template-columns": "none",
  "container-type": "normal",
  "font-family": "inherit",
  "font-weight": "inherit",
  "line-height": "inherit",
  "white-space": "normal",
  "text-overflow": "clip",
  "overflow-clip-margin": "0px",
  "text-decoration-line": "none",
  "text-underline-offset": "auto",
  "text-decoration-thickness": "auto",
  "text-decoration-color": "currentColor",
  "letter-spacing": "normal",
  "text-transform": "none",
  "font-variant-ligatures": "normal",
  "font-variant-numeric": "normal",
  "text-align": "start",
  direction: "inherit",
  "unicode-bidi": "normal",
  "--border-width": "0",
  "--border-color": "currentColor",
  "--padding-block": "0",
  "--padding-inline": "0",
  "--size-tracking": "normal",
  "--fx-color": "transparent",
  "--fx-spread": "6px",
  "--fx-duration": "2.4s",
  "--fx-fill": "transparent",
  "--fx-line": "currentColor",
  "--self-shadow": "0 0 #0000",
  "--self-inset-ring": "0 0 #0000",
  "--self-mirror": "none",
};

/**
 * Longhands set on the part's own element wherever they change, never through a custom property: the ground a part
 * makes for what it holds, which falls back to the ground around it with `inherit`, a keyword a custom property
 * cannot pass along.
 */
export const DIRECT = new Set(["--self-ground", "--self-ground-fill"]);

/** Custom properties a part carries for what reads them on it: its ground, the keyframes, the reset's mirroring. */
const CARRIED = new Set([...DIRECT, "--fx-color", "--fx-spread", "--fx-duration", "--self-mirror"]);

/** A term: a value of the part's look that its longhands read with @{--name}, never a property the part carries. */
export const isTerm = (prop) => prop.startsWith("--") && !CARRIED.has(prop);

/**
 * The look properties SELF Web draws for a part, by kind: in CSS, or in the markup (a part's words, its glyph, a held
 * component's picks, a line's shape). The generator stops at any other, so a property SELF adds is never dropped
 * without a word.
 */
export const DRAWN = {
  box: new Set([
    "direction", "align", "justify", "gap", "columns", "rule-width", "rule-color", "padding-block", "padding-inline", "padding-block-start", "padding-block-end",
    "padding-inline-start", "padding-inline-end", "width", "height", "min-width", "min-height", "max-width", "max-height", "radius", "fill", "foreground",
    "border-width", "border-style", "border-color", "border-block-start-width", "border-block-end-width", "border-inline-start-width", "border-inline-end-width",
    "border-block-start-color", "border-block-end-color", "border-inline-start-color", "border-inline-end-color", "ring-width", "ring-offset", "ring-color",
    "inset-ring-width", "inset-ring-color", "opacity", "shadow", "cursor", "hit-min", "transition", "effect", "effect-color", "effect-duration", "effect-spread",
    "position", "inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end", "pattern", "scroll", "wrap", "visible", "align-self",
    "text-size", "clip", "grow", "offset", "side", "span",
  ]),
  text: new Set(["font", "size", "weight", "color", "flow", "wrap", "decoration", "decoration-offset", "decoration-thickness", "decoration-color", "visible", "overflow", "effect", "case", "tracking", "numeric", "align", "direction", "align-self", "content"]),
  icon: new Set(["size", "color", "visible", "glyph", "mirror"]),
  line: new Set(["width", "height", "stroke", "stroke-width", "join", "cap", "dash", "curve", "wash", "end-dot", "end-ring", "end-ring-color", "mirror", "visible", "position", "inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end"]),
  component: new Set(["position", "inset-block-start", "inset-block-end", "inset-inline-start", "inset-inline-end", "visible", "align-self", "content", "picks", "state", "glyph", "show"]),
};

/** Look properties read and left for a later release: how a box arrives (enter), and the room text keeps for its longest value (reserve). */
export const LATER = new Set(["enter", "reserve"]);

/**
 * A look property's value in CSS, as an ordered map of longhand → { value, from }, where `from` is the set of look
 * properties the value depends on. `ctx` gives what a value can depend on beyond the look itself:
 *   scope      the component's name, for its vars
 *   type       the part's kind: box, text, slot, icon, line or component
 *   root       true for the component's outermost part
 *   parent     the resolved look of the box the part sits in, if any
 *   inputs     the component's inputs with their defaults, for extents that follow one
 *   lines      (n) => CSS for the height of n lines of the paragraph the box holds
 *   corners    true where the part's radius is ever per corner, so it is always written per corner
 *   anywhere   at rest only: the properties, and property=value pairs, any of the component's looks give the part
 *   dotted     whether any of the component's looks gives the part a dotted border
 */
export function lookCss(s, look) {
  const out = new Map();
  const put = (prop, value, ...from) => out.set(prop, { value, from: new Set(from) });
  const ctx = { ...look, has: (k, v) => (v === undefined ? s[k] !== undefined || look.anywhere?.has(k) : s[k] === v || look.anywhere?.has(`${k}=${v}`)) };
  const { scope } = ctx;
  if (ctx.type === "box") boxCss(s, ctx, put);
  else if (ctx.type === "text" || ctx.type === "slot") textCss(s, ctx, put);
  else if (ctx.type === "icon") iconCss(s, ctx, put);
  else if (ctx.type === "line") lineCss(s, ctx, put);
  else if (ctx.type === "component") placeCss(s, ctx, put);
  for (const [prop, v] of out) if (v.value === undefined) throw new Error(`${scope}: ${prop} has no value`);
  return out;
}

const inputDefault = (ctx, name) => {
  const d = ctx.inputs?.[name];
  return typeof d === "number" ? d : 0;
};

/** An extent (width or height) in CSS: hug fits the content, fill takes what the parent gives. */
function extentCss(v, ctx, axis) {
  if (v === "hug") return axis === "inline" ? "fit-content" : "auto";
  if (v === "fill") return "100%";
  if (v && typeof v === "object") {
    if (v.fraction !== undefined) return pct(v.fraction);
    if (v.input !== undefined) return `calc(var(--${v.input}, ${inputDefault(ctx, v.input)}) * 100%)`;
    if (v.lines !== undefined) return ctx.lines ? ctx.lines(v.lines) : "auto";
    if (v.characters !== undefined) return `${v.characters}ch`;
  }
  return lenCss(v, ctx.scope);
}

function placement(s, ctx, put) {
  const pos = s.position ?? "flow";
  const P = ["position"];
  if (pos === "overlay") put("position", "absolute", ...P);
  else if (pos === "sticky") put("position", "sticky", ...P);
  else if (pos === "anchored") {
    // A layer of its own against the part before it: below its anchor, over what follows.
    put("position", "absolute", ...P);
    put("z-index", "10", ...P);
    // Below its anchor, or beside it at the inline-end, as a submenu opens beside its item.
    const beside = s.side === "inline-end";
    const along = beside ? "inset-inline-start" : "inset-block-start";
    const across = beside ? "inset-block-start" : "inset-inline-start";
    if (s[along] === undefined) put(along, `calc(100% + ${lenCss(s.offset ?? 0, ctx.scope)})`, "position", "offset", "side");
    if (s[across] === undefined && s[beside ? "inset-block-end" : "inset-inline-end"] === undefined) put(across, "0", "position", "side");
  } else if (pos === "page") {
    // Over the whole page.
    put("position", "fixed", ...P);
    put("z-index", "100", ...P);
    for (const side of SIDES) if (s[`inset-${side}`] === undefined) put(`inset-${side}`, "0", ...P);
  } else if (ctx.type === "box") put("position", "relative", ...P);
  for (const side of SIDES) {
    const v = s[`inset-${side}`];
    if (v === undefined) continue;
    const k = `inset-${side}`;
    if (v && typeof v === "object" && v.at !== undefined) put(k, pct(v.at), k);
    else if (v && typeof v === "object" && v.along !== undefined) {
      const own = side.startsWith("inline") ? extentCss(s.width, ctx, "inline") : extentCss(s.height, ctx, "block");
      put(k, `calc((100% - ${own}) * var(--${v.along}, ${inputDefault(ctx, v.along)}))`, k, side.startsWith("inline") ? "width" : "height");
    } else put(k, lenCss(v, ctx.scope), k);
  }
  if (s["align-self"]) put("align-self", FLEX[s["align-self"]], "align-self");
}

/**
 * One column of a box's tracks. A fill column takes what is left and is the first to wrap; a hug column is as wide as
 * its widest cell, or with a number of shares (`{ fill: 2 }`) takes that many shares of what is left. A repeated column
 * is one per item of a list, its count written by the markup as --<list>-count; a list the use does not give is drawn
 * three times, so three is the count without it. A shared repeat is as wide as its widest cell and takes a share too.
 */
const trackCss = (t) =>
  t === "fill"
    ? "minmax(min-content, 1fr)"
    : t === "hug"
      ? "max-content"
      : t.fill
        ? `minmax(min-content, ${t.fill}fr)`
        : `repeat(var(--${t.repeat}-count, 3), ${t.share ? "minmax(max-content, 1fr)" : "max-content"})`;

function boxCss(s, ctx, put) {
  const { scope } = ctx;
  const overlay = s.position === "overlay";
  const grid = s.columns !== undefined;
  const fills = s.width === "fill";
  put("display", s.visible === false && s.position === "anchored" ? "none" : grid ? (ctx.root && !fills ? "inline-grid" : "grid") : ctx.root && !fills ? "inline-flex" : "flex", "columns", "width", "visible", "position");
  placement(s, ctx, put);
  if (grid) {
    const c = s.columns;
    // A row of its holder's grid lays its cells in the holder's columns: every row's cells line up, whatever they hold.
    if (c === "parent") put("grid-column", "1 / -1", "columns");
    put(
      "grid-template-columns",
      c === "parent"
        ? "subgrid"
        : typeof c === "number"
          ? `repeat(${c}, minmax(max-content, 1fr))`
          : c.input !== undefined
            ? `repeat(var(--${c.input}, ${inputDefault(ctx, c.input) || 1}), minmax(max-content, 1fr))`
            : c.tracks
              ? c.tracks.map(trackCss).join(" ")
              : `repeat(auto-fill, minmax(min(100%, ${lenCss(c.min, scope)}), 1fr))`,
      "columns",
    );
  }
  if (s.span) put("grid-column", s.span === "rest" ? "2 / -1" : "1 / -1", "span");
  if (s.visible === false && s.position !== "anchored") put("visibility", "hidden", "visible");
  // Shown is shown where what holds it is: visibility: visible would show a part inside a hidden one.
  else if (s.visible === true) put("visibility", "inherit", "visible");
  if (s.direction) put("flex-direction", s.direction, "direction");
  if (s.align) put("align-items", FLEX[s.align], "align");
  if (s.justify) put("justify-content", FLEX[s.justify], "justify");
  if (s.wrap !== undefined) put("flex-wrap", s.wrap ? "wrap" : "nowrap", "wrap");
  // A part that grows down a column and scrolls in it starts from its content's height: from 0, a scroll container's
  // automatic minimum is 0 too, so in a column as tall as its content (a dialog's) it took no height at all.
  const fromContent = s.grow && s.scroll === "block" && ctx.parent?.direction === "column";
  // A box that hugs its content but may be no wider than its place shrinks to it in a row too,
  // instead of pushing past its holder's edge.
  const shrinks = !s.grow && s.width === "hug" && s["max-width"] === "fill" && (s.position ?? "flow") === "flow";
  put("flex", s.grow ? (fromContent ? "1 1 auto" : "1 1 0") : shrinks ? "0 1 auto" : "none", "grow", ...(fromContent ? ["scroll"] : []), ...(shrinks ? ["width", "max-width", "position"] : []));
  if (shrinks) put("min-inline-size", "0", "max-width");
  if (s.grow) put("min-inline-size", "0", "grow");
  // Clip, unlike hidden, makes no scroll container, so focus or find-in-page cannot scroll what
  // it cuts. A box without corners cuts a little outside its padding box: a line is 1em tall
  // (Axiom 2), so text at its edge has ink past it.
  if (s.clip !== undefined) put("overflow", s.clip ? "clip" : "visible", "clip");
  if (s.clip && s.radius === 0) put("overflow-clip-margin", "0.25em", "clip", "radius");
  if (s["text-size"]) put("font-size", refCss(s["text-size"], scope), "text-size");
  if (s.gap !== undefined) put("gap", lenCss(s.gap, scope), "gap");
  for (const axis of ["block", "inline"]) {
    const both = `padding-${axis}`;
    if (s[both] !== undefined) put(`--${both}`, lenCss(s[both], scope), both);
    for (const end of ["start", "end"]) {
      const own = `padding-${axis}-${end}`;
      if (s[own] !== undefined) put(own, lenCss(s[own], scope), own);
      else if (ctx.has(both)) put(own, `@{--${both}}`);
    }
  }
  if (s["min-width"] !== undefined) put("min-inline-size", lenCss(s["min-width"], scope), "min-width");
  if (s["min-height"] !== undefined) put("min-block-size", lenCss(s["min-height"], scope), "min-height");
  // A layer against its anchor may fill the page's width, not its anchor's.
  if (s["max-width"] !== undefined) put("max-inline-size", s["max-width"] === "fill" ? (s.position === "anchored" ? "100vw" : "100%") : extentCss(s["max-width"], ctx, "inline"), "max-width", "position");
  if (s["max-height"] !== undefined) put("max-block-size", s["max-height"] === "fill" ? "100%" : extentCss(s["max-height"], ctx, "block"), "max-height");
  // An overlay held between two insets takes its size from them.
  const heldInline = overlay && s["inset-inline-start"] !== undefined && s["inset-inline-end"] !== undefined;
  const heldBlock = overlay && s["inset-block-start"] !== undefined && s["inset-block-end"] !== undefined;
  if (s.width !== undefined && !(heldInline && s.width === "fill")) put("inline-size", grid && fills ? "100%" : extentCss(s.width, ctx, "inline"), "width", "position", "inset-inline-start", "inset-inline-end");
  // Filling a row's height is stretching across it: 100% of a row that hugs its content resolves to auto.
  const stretched = s.height === "fill" && ctx.parent?.direction === "row" && !overlay;
  if (stretched && !s["align-self"]) put("align-self", "stretch", "height");
  if (s.height !== undefined && !stretched && !(heldBlock && s.height === "fill") && !(s.position === "page" && s.height === "fill"))
    put("block-size", extentCss(s.height, ctx, "block"), "height", "position", "inset-block-start", "inset-block-end");
  if (s.radius !== undefined) {
    if (ctx.corners) for (const [corner, css] of Object.entries(CORNERS)) put(css, s.radius && typeof s.radius === "object" ? (s.radius[corner] === undefined ? "0" : radiusCss(s.radius[corner], scope)) : radiusCss(s.radius, scope), "radius");
    else put("border-radius", radiusCss(s.radius, scope), "radius");
  }
  if (s.fill !== undefined) {
    put("background-color", colorCss(s.fill, scope), "fill");
    // A fill that is a ground is the ground of what lies inside: the name for the looks a component has on it, and
    // its color for what mixes with it.
    // A fill that is not a ground leaves the ground as it was around the part.
    if (ctx.grounds?.size) {
      const ground = isRef(s.fill) && ctx.grounds.has(s.fill);
      put("--self-ground", ground ? s.fill.slice(1, -1) : "inherit", "fill");
      put("--self-ground-fill", ground ? refCss(s.fill, scope) : "inherit", "fill");
    }
  }
  // A grid's lines are its gaps, showing its own color through; every cell holds an opaque tile over it.
  if (s["rule-width"] !== undefined) {
    put("gap", lenCss(s["rule-width"], scope), "rule-width");
    put("background-color", colorCss(s["rule-color"] ?? "transparent", scope), "rule-color", "rule-width");
  }
  if (s.pattern) {
    const color = colorCss(s.pattern.color, scope);
    const gap = s.pattern.gap === undefined ? "8px" : lenCss(s.pattern.gap, scope);
    // A hatch line's edges fade over a pixel: a hard stop on a diagonal steps from pixel to pixel and reads as jagged.
    if (s.pattern.kind === "hatch") put("background-image", `repeating-linear-gradient(45deg, ${color} 0 0.5px, transparent 1.5px ${gap})`, "pattern");
    else {
      put("background-image", `radial-gradient(circle, ${color} 0.75px, transparent 1px)`, "pattern");
      put("background-size", "4px 100%", "pattern");
      put("background-repeat", "repeat-x", "pattern");
      put("background-position", "0 50%", "pattern");
    }
  }
  if (s.foreground !== undefined) put("color", s.foreground === "current" ? "inherit" : colorCss(s.foreground, scope), "foreground");
  // A side's own width or color wins over the border's, whichever look gave which.
  if (s["border-width"] !== undefined) put("--border-width", lenCss(s["border-width"], scope), "border-width");
  if (s["border-color"] !== undefined) put("--border-color", colorCss(s["border-color"], scope), "border-color");
  for (const side of SIDES) {
    const width = `border-${side}-width`;
    const color = `border-${side}-color`;
    if (s[width] !== undefined) put(width, lenCss(s[width], scope), width);
    else if (ctx.has("border-width")) put(width, "@{--border-width}");
    if (s["border-style"] !== undefined && s["border-style"] !== "dotted") put(`border-${side}-style`, s["border-style"], "border-style");
    else if (s[width] !== undefined || s["border-width"] !== undefined) put(`border-${side}-style`, "solid", width, "border-width");
    if (s["border-style"] === "dotted") put(color, "transparent", "border-style");
    else if (s[color] !== undefined) put(color, colorCss(s[color], scope), color);
    else if (ctx.has("border-color")) put(color, "@{--border-color}", "border-style");
  }
  // STYLES.md, Dots: a dotted edge is round dots, 1.5 across and 4 apart, never the platform's square dotted border.
  // The border keeps its width and goes transparent, and a row of dots in the border's color is drawn along each edge.
  if (s["border-style"] === "dotted") {
    if (s.pattern || s.effect === "wave") throw new Error(`${scope}: a dotted border draws with background-image, which its pattern or wave also takes`);
    for (const side of SIDES) put(`border-${side}-style`, "solid", "border-style");
    const dot = "radial-gradient(circle, @{--border-color} 0.75px, transparent 1px)";
    put("background-image", [dot, dot, dot, dot].join(", "), "border-style", "border-color");
    put("background-size", "4px 2px, 4px 2px, 2px 4px, 2px 4px", "border-style");
    put("background-position", "0 0, 0 100%, 0 0, 100% 0", "border-style");
    put("background-repeat", "repeat-x, repeat-x, repeat-y, repeat-y", "border-style");
    put("background-origin", "border-box", "border-style");
  } else if (ctx.dotted && s["border-style"] !== undefined && !s.pattern && s.effect !== "wave")
    // A look that turns a part's dotted border solid takes its dots away.
    put("background-image", "none", "border-style");
  if (s["ring-width"] !== undefined) {
    put("outline-width", lenCss(s["ring-width"], scope), "ring-width");
    put("outline-style", "solid", "ring-width");
  }
  if (s["ring-color"] !== undefined) put("outline-color", colorCss(s["ring-color"], scope), "ring-color");
  if (s["ring-offset"] !== undefined) put("outline-offset", lenCss(s["ring-offset"], scope), "ring-offset");
  if (s.opacity !== undefined) put("opacity", typeof s.opacity === "number" ? String(s.opacity) : refCss(s.opacity, scope), "opacity");
  // Shadows are composed from parts, so a state can change the ring inside the edge and keep the layer's shadow.
  if (s.shadow !== undefined) put("--self-shadow", s.shadow === "none" ? "0 0 #0000" : refCss(s.shadow, scope), "shadow");
  // Firefox draws specks at rounded corners for an inset shadow of no width in a visible color, so a ring of 0 is
  // written as no shadow at all.
  if (s["inset-ring-width"] !== undefined || s["inset-ring-color"] !== undefined)
    put("--self-inset-ring", (s["inset-ring-width"] ?? 0) === 0 ? "0 0 #0000" : `inset 0 0 0 ${lenCss(s["inset-ring-width"], scope)} ${colorCss(s["inset-ring-color"] ?? "current", scope)}`, "inset-ring-width", "inset-ring-color");
  if (ctx.has("shadow") || ctx.has("inset-ring-width") || ctx.has("inset-ring-color") || ctx.has("effect", "glow"))
    put("box-shadow", "@{--self-shadow}, @{--self-inset-ring}", "shadow", "inset-ring-width", "inset-ring-color", "effect");
  if (s.cursor) put("cursor", s.cursor, "cursor");
  if (s.scroll === "inline") put("overflow-x", "auto", "scroll");
  if (s.scroll === "block") put("overflow-y", "auto", "scroll");
  if (s.transition !== undefined) {
    put("transition-property", "background-color, border-color, color, outline-color, box-shadow, opacity", "transition");
    put("transition-duration", durationCss(s.transition, scope), "transition");
  }
  effectCss(s, ctx, put, "box");
}

/** The motions STYLES.md names, drawn by the keyframes components.css carries. */
function effectCss(s, ctx, put, kind) {
  const { scope } = ctx;
  const e = s.effect;
  if (e === undefined) return;
  if (kind === "box") {
    if (e === "pulse" || e === "glow") {
      put("--fx-color", s["effect-color"] !== undefined ? colorCss(s["effect-color"], scope) : "@{background-color}", "effect", "effect-color", "fill");
      if (s["effect-duration"] !== undefined) put("--fx-duration", durationCss(s["effect-duration"], scope), "effect-duration");
      if (s["effect-spread"] !== undefined) put("--fx-spread", lenCss(s["effect-spread"], scope), "effect-spread");
    }
    if (e === "wave") {
      // A loading box: its border becomes a band of light sweeping along it, under its own fill, or the ground where
      // it has none. The fill is read from the part's background color, so it follows whatever sets that.
      for (const side of SIDES) put(`border-${side}-color`, "transparent", "effect");
      put(
        "background-image",
        "linear-gradient(@{background-color}, @{background-color}), linear-gradient(var(--self-ground-fill), var(--self-ground-fill)), linear-gradient(90deg, var(--color-border-strong) 30%, var(--color-accent) 50%, var(--color-border-strong) 70%)",
        "effect",
        "pattern",
      );
      put("background-origin", "padding-box, padding-box, border-box", "effect");
      put("background-clip", "padding-box, padding-box, border-box", "effect");
      put("background-size", "auto, auto, 300% 100%", "effect", "pattern");
      put("animation", "self-wave 2s linear infinite", "effect");
    } else if (e === "pulse") put("animation", "self-pulse var(--fx-duration) ease-out infinite", "effect");
    else if (e === "spin") put("animation", "self-spin 1s linear infinite", "effect");
    else put("animation", "none", "effect");
    if (e === "glow")
      put("--self-shadow", "0 0 0 1px color-mix(in srgb, @{--fx-color} 50%, transparent), 0 0 2px 1px color-mix(in srgb, @{--fx-color} 30%, transparent)", "effect", "shadow");
  } else {
    if (e === "wave") {
      put("color", "transparent", "effect", "color");
      put("background-image", "linear-gradient(90deg, var(--color-text-muted) 30%, var(--color-text) 50%, var(--color-text-muted) 70%)", "effect");
      put("background-size", "300% 100%", "effect");
      put("background-clip", "text", "effect");
      put("--fx-line", s.color === undefined || s.color === "current" ? "currentColor" : colorCss(s.color, scope), "effect", "color");
      put("text-decoration-color", "@{--fx-line}", "effect");
      put("animation", "self-wave-text 2s linear infinite", "effect");
    } else put("animation", "none", "effect");
  }
}

function textCss(s, ctx, put) {
  const { scope } = ctx;
  if (ctx.type === "slot") put("display", "contents");
  if (s.font !== undefined && s.font !== "inherit") put("font-family", refCss(s.font, scope), "font");
  if (s.size !== undefined && s.size !== "inherit") put("font-size", refCss(s.size, scope), "size");
  if (s.weight !== undefined && s.weight !== "inherit") put("font-weight", String(s.weight), "weight");
  if (s.color !== undefined) put("color", s.color === "current" ? "inherit" : colorCss(s.color, scope), "color");
  // A line has no line height (Axiom 2); a paragraph takes its type step's, whichever look gave the step.
  const step = typeof s.size === "string" && s.size.startsWith("{size-") ? s.size.slice(6, -1) : null;
  if (step) put("--leading", `var(--line-height-${step})`, "size");
  if (s.flow === "paragraph") {
    if (step) put("line-height", "@{--leading}", "flow");
    else if (ctx.has("size") && s.size === undefined) throw new Error(`${scope}: a paragraph whose type step only a later look gives, which SELF Web does not draw yet`);
    else put("line-height", "inherit", "flow", "size");
  } else if (s.flow !== undefined || s.size !== undefined) put("line-height", "1", "flow");
  if (s.wrap !== undefined) put("white-space", s.wrap === false ? "nowrap" : "normal", "wrap");
  if (s.overflow !== undefined) {
    // A line is 1em tall (Axiom 2), so hiding what overflows it would cut descenders and accents.
    // A truncated line clips only along its inline axis; clip, unlike hidden, leaves the block
    // axis visible.
    put("overflow", s.overflow === "truncate" ? "clip visible" : s.overflow === "scroll" ? "auto" : "visible", "overflow");
    put("text-overflow", s.overflow === "truncate" ? "ellipsis" : "clip", "overflow");
    // A scroller clips both axes, so a scrolling line gets room for its ink above and below,
    // taken back by its margin: the box still measures 1em to everything around it.
    if (s.overflow === "scroll" && s.flow !== "paragraph") {
      put("padding-block", "0.25em", "overflow");
      put("margin-block", "-0.25em", "overflow");
    }
    if (s.overflow !== "grow") put("min-inline-size", "0", "overflow");
  }
  if (s.decoration !== undefined) {
    put("text-decoration-line", s.decoration, "decoration");
    if (s.decoration === "underline") {
      put("text-underline-offset", lenCss(s["decoration-offset"] ?? 0, scope), "decoration", "decoration-offset");
      put("text-decoration-thickness", lenCss(s["decoration-thickness"] ?? 1, scope), "decoration", "decoration-thickness");
      put("text-decoration-color", s["decoration-color"] === undefined || s["decoration-color"] === "current" ? "currentColor" : colorCss(s["decoration-color"], scope), "decoration", "decoration-color");
    }
  }
  // A look's own tracking wins; otherwise text at a type step takes the step's, from the system's tracking rule.
  if (step?.startsWith("type-")) put("--size-tracking", `calc(var(--tracking-${step}) * 1em)`, "size");
  if (s.tracking !== undefined) put("letter-spacing", `${s.tracking}em`, "tracking");
  else if (step?.startsWith("type-") || (s.size === undefined && ctx.has("size"))) put("letter-spacing", "@{--size-tracking}");
  if (s.case !== undefined) put("text-transform", s.case === "upper" ? "uppercase" : "none", "case");
  if (s.font !== undefined) put("font-variant-ligatures", s.font === "{font-mono}" ? "none" : "normal", "font");
  if (s.numeric !== undefined) put("font-variant-numeric", s.numeric === "tabular" ? "tabular-nums" : "normal", "numeric");
  if (s.align !== undefined) put("text-align", s.align, "align");
  if (s.direction === "ltr") {
    put("direction", "ltr", "direction");
    put("unicode-bidi", "isolate", "direction");
  }
  if (s["align-self"]) put("align-self", FLEX[s["align-self"]], "align-self");
  if (ctx.type === "text") {
    // Hidden from sight only: still read.
    if (s.visible === false) {
      put("position", "absolute", "visible");
      put("inline-size", "1px", "visible");
      put("block-size", "1px", "visible");
      put("overflow", "hidden", "visible", "overflow");
      put("clip-path", "inset(50%)", "visible");
      put("white-space", "nowrap", "visible", "wrap");
    } else if (s.visible === true) put("clip-path", "none", "visible");
    effectCss(s, ctx, put, "text");
  }
}

function iconCss(s, ctx, put) {
  const { scope } = ctx;
  put("display", "block");
  put("flex", "none");
  if (s.size !== undefined) {
    put("inline-size", lenCss(s.size, scope), "size");
    put("block-size", lenCss(s.size, scope), "size");
  }
  if (s.color !== undefined) put("color", s.color === "current" ? "inherit" : colorCss(s.color, scope), "color");
  if (s.visible !== undefined) put("visibility", s.visible === false ? "hidden" : "inherit", "visible");
  // Directional glyphs turn over in right-to-left text.
  if (s.mirror !== undefined) put("--self-mirror", s.mirror ? "scaleX(-1)" : "none", "mirror");
}

function lineCss(s, ctx, put) {
  const { scope } = ctx;
  put("display", "block");
  put("flex", "none");
  put("overflow", "visible");
  if (s.stroke !== undefined) put("color", colorCss(s.stroke, scope), "stroke");
  if (s.visible !== undefined) put("visibility", s.visible === false ? "hidden" : "inherit", "visible");
  placement(s, ctx, put);
  // A line is an SVG, a replaced element: its insets alone do not stretch it, as they do a box in an overlay, so its
  // extents are written wherever it is placed. Without them an overlaid line took its square viewBox's ratio and drew
  // past its plot once the plot was wider than tall.
  if (s.width !== undefined) put("inline-size", extentCss(s.width, ctx, "inline"), "width");
  if (s.height !== undefined) put("block-size", extentCss(s.height, ctx, "block"), "height");
  if (s.mirror !== undefined) put("--self-mirror", s.mirror ? "scaleX(-1)" : "none", "mirror");
}

/** A held component's place in its holder: how it sits, never how it looks. */
function placeCss(s, ctx, put) {
  if (s.position === "overlay") placement(s, ctx, put);
  else {
    if (s["align-self"]) put("align-self", FLEX[s["align-self"]], "align-self");
    for (const side of SIDES) if (s[`inset-${side}`] !== undefined) put(`inset-${side}`, lenCss(s[`inset-${side}`], ctx.scope), `inset-${side}`);
  }
  if (s.visible !== undefined) put("visibility", s.visible === false ? "hidden" : "inherit", "visible");
}
