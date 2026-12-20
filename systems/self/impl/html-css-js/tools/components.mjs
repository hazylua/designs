// SELF's components as CSS rules, for SELF Web's components.css. Tooling, not part of the definition: plain Node 20 or
// later, no dependencies.
//
// Each component is drawn from its file in the order a look resolves in (components.schema.json): the base, each axis
// value, each value's look on a ground, each condition, then each state in the file's order with the axis values'
// looks for it. Every rule has no specificity (:where), so a later rule wins as a later look does.
//
// The markup this styles:
//   - every part is an element with data-scope="<component>" and data-part="<part>"; the outermost part carries the
//     component's axis values as data-<axis>="<value>" (a value left out is the axis's default)
//   - a part that repeats per item and has an axis of its own (a table's row) carries that axis's value
//   - a held component (a part of type component) is that component's own outermost part, with
//     data-held="<holder>.<part>" for where its holder places it
//   - a state is real when its trigger is: the pointer over it (:hover), pressed (:active), focus shown
//     (:focus-visible, on the part or inside it), or for a declared state the WAI-ARIA state it exposes (aria-pressed,
//     aria-current, aria-busy, aria-disabled or :disabled, aria-expanded, aria-invalid). data-<state> on the same
//     element makes any state real, for a page that shows them side by side
//
// A part's property that never changes is written on the part. One that an axis value, a state, a ground or a
// condition changes is a custom property, --<component>-<part>-<property>, declared on the outermost part and set
// again where the change is real; each part reads it, so a component nested in another of its kind (a submenu) is
// drawn from its own values, never its outer one's.
import { lookOf } from "../../../tools/resolve.mjs";
import { DIRECT, DRAWN, INITIAL, isTerm, LATER, lookCss } from "./look-css.mjs";

const isRef = (v) => typeof v === "string" && /^\{[^{}]+\}$/.test(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

/* ---------------------------------------------------------------- reading a definition */

/** Every look in a definition, so placeholders can be written into each. */
function eachLook(def, fn) {
  const at = (look) => look && fn(look);
  at(def.base);
  for (const ax of def.axes ?? [])
    for (const v of Object.values(ax.values)) {
      at(v.look);
      for (const s of Object.values(v.states ?? {})) at(s);
      for (const g of Object.values(v["on-ground"] ?? {})) {
        at(g.look);
        for (const s of Object.values(g.states ?? {})) at(s);
      }
    }
  for (const s of def.states ?? []) at(s.look);
  for (const c of def.conditions ?? []) at(c.look);
}

/**
 * A copy of the definition the resolver leaves its vars and its ground in, as placeholders: "var:<name>" becomes
 * {self-var-<name>} and "ground" {self-ground-fill}, which the translation writes as custom properties. Returns the
 * copy and each axis value's vars.
 */
function prepared(def) {
  const out = clone(def);
  const swap = (v) => {
    if (typeof v === "string") return v === "ground" ? "{self-ground-fill}" : v.startsWith("var:") ? `{self-var-${v.slice(4)}}` : v;
    if (Array.isArray(v)) return v.map(swap);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, swap(x)]));
    return v;
  };
  eachLook(out, (look) => {
    for (const style of Object.values(look)) for (const [k, v] of Object.entries(style)) style[k] = swap(v);
  });
  const vars = new Map();
  for (const ax of out.axes ?? [])
    for (const [name, v] of Object.entries(ax.values)) {
      if (v.vars) vars.set(`${ax.axis}=${name}`, v.vars);
      delete v.vars;
    }
  return { def: out, vars };
}

/**
 * Where a look changes, in resolution order: { kind, axis?, value?, ground?, condition?, state?, applied?, look,
 * picks, states }. `look` is what the change writes; `picks`, `states`, `ground` and `condition` are the context
 * whose resolved look gives the values it writes.
 */
function changes(def) {
  const out = [{ kind: "base", look: def.base ?? {}, picks: {}, states: [] }];
  const axes = def.axes ?? [];
  for (const ax of axes) for (const [v, value] of Object.entries(ax.values)) out.push({ kind: "axis", axis: ax, value: v, look: value.look ?? {}, picks: { [ax.axis]: v }, states: [] });
  for (const ax of axes)
    for (const [v, value] of Object.entries(ax.values))
      for (const [g, on] of Object.entries(value["on-ground"] ?? {})) out.push({ kind: "ground", axis: ax, value: v, ground: g, look: on.look ?? {}, picks: { [ax.axis]: v }, states: [] });
  for (const c of def.conditions ?? []) out.push({ kind: "condition", condition: c, look: c.look ?? {}, picks: {}, states: [] });
  for (const s of def.states ?? []) {
    for (const n of s.as ? [s.as, s.state] : [s.state]) {
      const applied = def.states.find((x) => x.state === n);
      out.push({ kind: "state", state: s, applied: n, look: applied.look ?? {}, picks: {}, states: [s.state] });
      for (const ax of axes)
        for (const [v, value] of Object.entries(ax.values))
          if (value.states?.[n]) out.push({ kind: "state", state: s, applied: n, axis: ax, value: v, look: value.states[n], picks: { [ax.axis]: v }, states: [s.state] });
      for (const ax of axes)
        for (const [v, value] of Object.entries(ax.values))
          for (const [g, on] of Object.entries(value["on-ground"] ?? {}))
            if (on.states?.[n]) out.push({ kind: "state", state: s, applied: n, axis: ax, value: v, ground: g, look: on.states[n], picks: { [ax.axis]: v }, states: [s.state] });
    }
  }
  return out;
}

/* ---------------------------------------------------------------- one component as rules */

/**
 * One component as an ordered list of rules: { change, element, part, decls }, where `element` is the part whose
 * element the rule's condition is read on (the outermost part, a part a state is on, the part an axis repeats with),
 * `part` the part whose properties it sets, and `decls` a Map of longhand → value. The first rules are the base, one
 * per part. Also returns the parts by name with their kind and holder.
 */
export function componentRules(source, { grounds }) {
  const { def, vars } = prepared(source);
  const scope = def.name;
  const parts = new Map(def.anatomy.map((p) => [p.part, p]));
  const root = def.anatomy.find((p) => !p.in).part;
  const defaults = Object.fromEntries((def.axes ?? []).map((ax) => [ax.axis, ax.default]));
  const inputs = Object.fromEntries(Object.entries(def.inputs ?? {}).filter(([, i]) => typeof i.default === "number").map(([k, i]) => [k, i.default]));
  const holds = (outer, inner) => {
    for (let p = parts.get(inner); p; p = parts.get(p.in)) if (p.part === outer) return true;
    return false;
  };
  // A box that holds a slot or a component is the ground of what it holds.
  eachLook(def, (look) => {
    for (const [part, s] of Object.entries(look)) {
      const kind = parts.get(part)?.type === "slot" ? "text" : parts.get(part)?.type;
      for (const k of Object.keys(s)) if (DRAWN[kind] && !DRAWN[kind].has(k) && !LATER.has(k)) throw new Error(`${scope}: ${part} has ${k}, which SELF Web does not draw yet`);
    }
  });
  const groundBoxes = new Set(def.anatomy.filter((p) => p.type === "box" && def.anatomy.some((q) => (q.type === "slot" || q.type === "component") && holds(p.part, q.part))).map((p) => p.part));

  // What any look gives each part, so the part's longhands at rest read every term a later look sets.
  const anywhere = new Map(def.anatomy.map((p) => [p.part, new Set()]));
  eachLook(def, (look) => {
    for (const [part, s] of Object.entries(look))
      for (const [k, v] of Object.entries(s)) {
        anywhere.get(part)?.add(k);
        if (typeof v === "string") anywhere.get(part)?.add(`${k}=${v}`);
      }
  });

  const all = changes(def);
  // The base is the base look alone: each axis value, the default's too, is a rule of its own, so choosing another
  // value never keeps what the default set.
  const bare = { ...def, axes: [] };
  const resolved = (ch) =>
    ch.kind === "base" ? lookOf(bare, {}) : lookOf(def, { picks: { ...defaults, ...ch.picks }, states: ch.states, ground: ch.ground, condition: ch.condition?.condition ?? null });
  // A part written per corner in one look is written per corner in all.
  const corners = new Set();
  const looks = all.map(resolved);
  for (const look of looks) for (const [part, s] of Object.entries(look)) if (s.radius && typeof s.radius === "object") corners.add(part);

  const cssOf = (look, part, atRest = false) => {
    const p = parts.get(part);
    // The lines a box's paragraph text takes, with the block padding and border around them.
    const lines = (n) => {
      const inside = (name) => def.anatomy.filter((x) => x.in === name).flatMap((x) => [x, ...inside(x.part)]);
      const para = inside(part).find((x) => (x.type === "text" || x.type === "slot") && look[x.part]?.flow === "paragraph" && isRef(look[x.part]?.size));
      if (!para) return "auto";
      const holder = look[para.in] ?? {};
      const step = look[para.part].size.slice(6, -1);
      const pad = (typeof holder["padding-block"] === "number" ? holder["padding-block"] : 0) * 2 + (typeof holder["border-width"] === "number" ? holder["border-width"] : 0) * 2;
      return `calc(${n} * var(--size-${step}) * var(--line-height-${step}) + ${pad}px)`;
    };
    return lookCss(look[part] ?? {}, {
      scope,
      type: p.type,
      root: part === root,
      parent: p.in ? look[p.in] : undefined,
      inputs,
      lines,
      corners: corners.has(part),
      grounds: groundBoxes.has(part) ? grounds : new Set(),
      anywhere: atRest ? anywhere.get(part) : undefined,
      // Whether any look of the part draws a dotted border, so a look that turns it solid takes the dots away.
      dotted: anywhere.get(part)?.has("border-style=dotted") ?? false,
    });
  };

  const rules = [];
  all.forEach((ch, i) => {
    // What the change writes is its own value: a later axis or state may overwrite it in the representative look, but
    // in the cascade that later change is a later rule of its own. The rest of the look gives what a value depends on.
    const look = ch.kind === "base" ? looks[i] : Object.fromEntries(Object.entries(looks[i]).map(([part, s]) => [part, { ...s, ...(ch.look[part] ?? {}) }]));
    // Where the change is read: a state on a part reads it there; an axis that repeats per item reads it on the item.
    const per = ch.axis?.per;
    const on = ch.kind === "state" ? ch.state.on : undefined;
    if (per && on && per !== on) throw new Error(`${scope}: ${ch.axis.axis} repeats with ${per} but state ${ch.state.state} is read on ${on}`);
    const element = per ?? on ?? root;
    for (const [part, style] of Object.entries(ch.kind === "base" ? Object.fromEntries(def.anatomy.map((p) => [p.part, look[p.part] ?? {}])) : ch.look)) {
      if (!parts.has(part)) throw new Error(`${scope}: a look names ${part}, which its anatomy does not list`);
      const css = cssOf(look, part, ch.kind === "base");
      const touched = new Set(Object.keys(style));
      const decls = new Map();
      for (const [prop, v] of css) if (ch.kind === "base" || [...v.from].some((f) => touched.has(f))) decls.set(prop, v.value);
      if (per && !holds(per, part)) throw new Error(`${scope}: ${ch.axis.axis} repeats with ${per} but its look changes ${part}, outside it`);
      if (decls.size || ch.kind === "base") rules.push({ change: ch, element, part, decls });
    }
    // An axis value's vars are custom properties its parts read.
    const own = vars.get(`${ch.axis?.axis}=${ch.value}`);
    if (ch.kind === "axis" && own)
      rules.push({ change: ch, element, part: element, decls: new Map(Object.entries(own).map(([k, v]) => [`--${scope}-${k}`, isRef(v) ? `var(--${v.slice(1, -1)})` : v])), vars: true });
  });
  return { scope, root, parts, rules, holds, inputs, cssOf };
}

/* ---------------------------------------------------------------- selectors */

const attr = (name, value) => `[${name}="${value}"]`;

/** The CSS that makes one state real, on the element it is read on. */
export function stateSelector(scope, state) {
  const own = `[data-${state.state}]`;
  if (state.trigger === "pointer-over") return `:is(:hover, ${own})`;
  if (state.trigger === "pointer-down") return `:is(:active, ${own})`;
  if (state.trigger === "focus-visible") return `:is(:focus-visible, :has(:focus-visible), ${own})`;
  const exposes = state.exposes === undefined ? [] : typeof state.exposes === "string" ? [state.exposes] : [...new Set(Object.values(state.exposes))];
  const aria = exposes.flatMap((a) => (a === "aria-current" ? [`[aria-current]:not([aria-current="false"])`] : a === "aria-disabled" ? [`[aria-disabled="true"]`, ":disabled"] : [`[${a}="true"]`]));
  if (!aria.length) return own;
  // The state may be exposed on the part that carries it (a disabled input, an expanded trigger) rather than the whole.
  return `:is(${own}, ${aria.join(", ")}, :has(:is([data-scope="${scope}"], [data-held^="${scope}."]):is(${aria.join(", ")})))`;
}

/** The media query or container query of a condition, or a selector it adds, from its `when`. */
function conditionWrap(scope, c) {
  const queries = [];
  let container = null;
  let selector = "";
  for (const [k, v] of Object.entries(c.when)) {
    if (k === "pointer") queries.push(`(pointer: ${v})`);
    else if (k === "window-below") queries.push(`(width < ${v}px)`);
    else if (k === "reduced-motion") queries.push(v ? "(prefers-reduced-motion: reduce)" : "(prefers-reduced-motion: no-preference)");
    else if (k === "reduced-transparency") queries.push(v ? "(prefers-reduced-transparency: reduce)" : "(prefers-reduced-transparency: no-preference)");
    else if (k === "forced-colors") queries.push(v ? "(forced-colors: active)" : "(forced-colors: none)");
    else if (k === "container-below") container = `self-${scope} (inline-size < ${v}px)`;
    else if (k === "direction") selector = `:dir(${v})`;
    else throw new Error(`${scope}: condition ${c.condition} has ${k}, which SELF Web does not draw yet`);
  }
  return { media: queries.length ? queries.join(" and ") : null, container, selector };
}

/* ---------------------------------------------------------------- one component as CSS */

/** Longhands that inherit when unset, so an unset custom property read by one acts as `inherit`. */
const INHERITED = new Set(["visibility", "color", "font-family", "font-size", "font-weight", "line-height", "text-align", "direction", "letter-spacing", "text-transform", "font-variant-numeric", "white-space", "cursor"]);

const varName = (scope, part, prop) => `--${scope}-${part}-${prop.replace(/^--/, "")}`;
const block = (selector, decls, indent = "  ") => `${indent}${selector} {\n${decls.map(([k, v]) => `${indent}  ${k}: ${v};`).join("\n")}\n${indent}}`;

/**
 * The CSS for one component. `rules` from componentRules. Returns { css, held }, where `held` is the rules placing
 * held components, written after every component so a holder's placement wins over the held component's own.
 */
export function componentCss(def, built) {
  const { scope, root, parts, rules, holds } = built;
  const sel = (part) => (parts.get(part).type === "component" ? attr("data-held", `${scope}.${part}`) : `${attr("data-scope", scope)}${attr("data-part", part)}`);
  const states = new Map((def.states ?? []).map((s) => [s.state, s]));
  const axisValue = (ax, v) => (v === ax.default ? `:is(${attr(`data-${ax.axis}`, v)}, :not([data-${ax.axis}]))` : attr(`data-${ax.axis}`, v));

  // Which longhands of which part change: those are custom properties. One every rule sets as it is at rest does not.
  const base = rules.filter((r) => r.change.kind === "base");
  const later = rules.filter((r) => r.change.kind !== "base" && !r.vars);
  const baseOf = new Map(base.map((r) => [r.part, r.decls]));
  const valuesOf = new Map();
  for (const r of [...base, ...later])
    for (const [k, v] of r.decls) {
      const key = `${r.part}|${k}`;
      if (!valuesOf.has(key)) valuesOf.set(key, new Set());
      valuesOf.get(key).add(v);
    }
  // A term no value of its part reads (a type step's line height on a line of text) changes nothing.
  const read = (part, prop) => [...valuesOf].some(([k, vs]) => k.startsWith(`${part}|`) && [...vs].some((v) => String(v).includes(`@{${prop}}`)));
  const varies = new Set(
    later.flatMap((r) => [...r.decls.keys()].filter((k) => !DIRECT.has(k)).map((k) => `${r.part}|${k}`)).filter((key) => {
      const [part, prop] = key.split("|");
      if (isTerm(prop) && !read(part, prop)) return false;
      return !(valuesOf.get(key).size === 1 && baseOf.get(part).has(prop));
    }),
  );
  for (const key of varies) {
    const [part, prop] = key.split("|");
    if (!baseOf.get(part).has(prop) && INITIAL[prop] === undefined) throw new Error(`${scope}: ${part} changes ${prop}, which has no value at rest`);
  }

  // A longhand some rules set to a term alone (a side to the border's width) falls back to that term where it is
  // read, on the part, so the term's own changes reach it there; those rules set its custom property to initial.
  const pure = (v) => /^@\{([a-z-]+)\}$/.exec(String(v))?.[1];
  const fallbackOf = new Map();
  for (const key of varies) {
    const targets = new Set([...valuesOf.get(key)].map(pure).filter(Boolean));
    if (targets.size > 1) throw new Error(`${scope}: ${key.replace("|", "'s ")} reads more than one term`);
    if (targets.size) fallbackOf.set(key, [...targets][0]);
  }
  // A longhand or term as the part reads it: its custom property where it changes, its value at rest where not.
  const ref = (part, prop, seen = []) => {
    const key = `${part}|${prop}`;
    if (seen.includes(key)) throw new Error(`${scope}: ${part}'s ${prop} reads itself`);
    if (varies.has(key)) return fallbackOf.has(key) ? `var(${varName(scope, part, prop)}, ${ref(part, fallbackOf.get(key), [...seen, key])})` : `var(${varName(scope, part, prop)})`;
    const v = baseOf.get(part).get(prop) ?? INITIAL[prop];
    if (v === undefined) throw new Error(`${scope}: ${part} reads ${prop}, which has no value at rest`);
    return deref(part, v, [...seen, key]);
  };
  const deref = (part, value, seen = []) => String(value).replace(/@\{([a-z-]+)\}/g, (_, prop) => ref(part, prop, seen));
  // A value as its custom property holds it. `inherit` in a custom property inherits the property itself, so a part
  // shown by an axis of what holds it took the hidden value from further out; `initial` leaves the var unset, and an
  // inherited longhand that reads an unset var takes its holder's value, which is what `inherit` meant.
  const held = (part, prop, value) => {
    if (fallbackOf.has(`${part}|${prop}`) && pure(value) === fallbackOf.get(`${part}|${prop}`)) return "initial";
    const v = deref(part, value);
    return v === "inherit" && INHERITED.has(prop) ? "initial" : v;
  };

  const out = [];
  const heldOut = [];
  // Every custom property the component's parts read, at rest, on its outermost part.
  const rest = [];
  for (const key of [...varies].sort()) {
    const [part, prop] = key.split("|");
    rest.push([varName(scope, part, prop), held(part, prop, baseOf.get(part).get(prop) ?? INITIAL[prop])]);
  }
  const vars = rules.filter((r) => r.vars && r.change.value === r.change.axis.default && !r.change.axis.per);
  for (const r of vars) for (const [k, v] of r.decls) rest.push([k, v]);
  const containerQuery = (def.conditions ?? []).some((c) => c.when["container-below"] !== undefined);
  // A part's own longhands: what never changes, as it is; what changes, from its custom property. Terms only reach
  // the part through the longhands that read them.
  for (const r of base) {
    const decls = [...r.decls].filter(([k]) => !isTerm(k)).map(([k, v]) => [k, varies.has(`${r.part}|${k}`) ? ref(r.part, k) : deref(r.part, v)]);
    for (const key of varies) {
      const [part, prop] = key.split("|");
      if (part === r.part && !r.decls.has(prop) && !isTerm(prop)) decls.push([prop, ref(part, prop)]);
    }
    if (r.part === root) {
      decls.unshift(...rest);
      // Capitals are a slot's choice for its own text: a component placed in that slot starts in its own case, as a
      // button does by the platform's default and a link would not.
      if (!decls.some(([k]) => k === "text-transform")) decls.push(["text-transform", "none"]);
      if (containerQuery) decls.push(["container", `self-${scope} / inline-size`]);
    }
    if (!decls.length) continue;
    (parts.get(r.part).type === "component" ? heldOut : out).push(block(`:where(${sel(r.part)})`, decls));
    // The smallest hit area on a coarse pointer, extended invisibly around the part.
    const hit = def.base?.[r.part]?.["hit-min"];
    if (hit !== undefined) {
      const size = isRef(hit) ? `var(--${hit.slice(1, -1)})` : `${hit}px`;
      out.push(`  @media (pointer: coarse) {\n${block(`:where(${sel(r.part)})::after`, [["content", '""'], ["position", "absolute"], ["inset-block", `min(0px, calc((100% - ${size}) / 2))`], ["inset-inline", `min(0px, calc((100% - ${size}) / 2))`]], "    ")}\n  }`);
    }
  }

  // Where each custom property has been set by an element other than the outermost part: a later rule on the outermost
  // part sets it there too, or that element's own earlier value would win over what it inherits.
  const setAt = new Map();
  const stateRules = [];
  const heldRules = [];
  for (const r of rules) {
    if (r.change.kind === "base") continue;
    // The default value's vars are declared at rest already.
    if (r.vars && r.change.value === r.change.axis.default && !r.change.axis.per) continue;
    const ch = r.change;
    const conds = { root: [], element: [] };
    if (ch.axis) (ch.axis.per ? conds.element : conds.root).push(axisValue(ch.axis, ch.value));
    let wrap = null;
    let containerWrap = null;
    if (ch.kind === "condition") {
      const w = conditionWrap(scope, ch.condition);
      wrap = w.media;
      containerWrap = w.container;
      if (w.selector) conds.root.push(w.selector);
    }
    if (ch.kind === "state") {
      const s = ch.state;
      (s.on ? conds.element : conds.root).push(stateSelector(scope, s));
      // A state another turns off is real only while that other is not.
      for (const other of def.states ?? []) {
        if (!(other.suppresses ?? []).includes(s.state)) continue;
        const off = stateSelector(scope, other);
        if (other.on) conds.element.push(`:not(:has(${sel(other.on)}${off}))`);
        else conds.root.push(`:not(${off})`);
      }
    }
    const groundWrap = ch.ground ? `style(--self-ground: ${ch.ground.slice(1, -1)})` : null;
    // Where the rule's values are set: on the element its condition is read on, when the part lies in it; otherwise on
    // the outermost part, which has the element in it.
    const element = r.element;
    const inside = element === root || holds(element, r.part) || r.vars;
    let target;
    let targetSel;
    const rootSel = `${sel(root)}${conds.root.join("")}`;
    if (containerWrap) {
      // A container query is read by the parts inside the outermost part, so the values are set on the part itself.
      target = r.part;
      targetSel = `${conds.root.length ? `:where(${sel(root)}${conds.root.join("")}) ` : ""}${sel(r.part)}`;
    } else if (element === root) {
      target = root;
      targetSel = rootSel;
    } else if (inside) {
      target = element;
      targetSel = `${conds.root.length ? `${rootSel} ` : ""}${sel(element)}${conds.element.join("")}`;
    } else {
      target = root;
      targetSel = `${rootSel}:has(${sel(element)}${conds.element.join("")})`;
    }
    const direct = r.vars ? [] : [...r.decls].filter(([k]) => DIRECT.has(k)).map(([k, v]) => [k, deref(r.part, v)]);
    const decls = r.vars ? [...r.decls] : [...r.decls].filter(([k]) => varies.has(`${r.part}|${k}`)).map(([k, v]) => [varName(scope, r.part, k), held(r.part, k, v)]);
    const blocks = [targetSel];
    // A value set earlier on an element inside the target is set there again, so this later value wins there too.
    for (const [k] of decls) {
      for (const at of setAt.get(k) ?? []) if (at !== target && (target === root || holds(target, at))) blocks.push(`${targetSel} ${sel(at)}`);
      if (!setAt.has(k)) setAt.set(k, new Set());
      setAt.get(k).add(target);
    }
    const list = parts.get(r.part).type === "component" && !r.vars ? heldRules : stateRules;
    const wraps = [wrap && `@media ${wrap}`, containerWrap && `@container ${containerWrap}`, groundWrap && `@container ${groundWrap}`].filter(Boolean);
    const add = (selector, d) => {
      if (!d.length) return;
      // Consecutive rules for the same element and condition are one block.
      const last = list.at(-1);
      if (last && last.selector === selector && last.wraps.join() === wraps.join()) last.decls.push(...d);
      else list.push({ selector, wraps, decls: d });
    };
    add(`:where(${[...new Set(blocks)].join(", ")})`, decls);
    // A longhand set on the part itself: on the target when it is the part, or on the part inside it.
    if (direct.length) add(`:where(${target === r.part ? targetSel : `${targetSel} ${sel(r.part)}`})`, direct);
  }
  const write = (r) => {
    let text = block(r.selector, r.decls);
    for (const w of [...r.wraps].reverse()) text = `  ${w} {\n${text.replace(/^/gm, "  ")}\n  }`;
    return text;
  };
  out.push(...stateRules.map(write));
  heldOut.push(...heldRules.map(write));
  return { css: out.join("\n"), held: heldOut.join("\n") };
}

/* ---------------------------------------------------------------- the whole file */

/** What every part starts from: no margin, the text and color it sits in, and nothing the platform draws of its own. */
export const RESET = `  :where([data-scope]) {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0 solid;
    background: none;
    font: inherit;
    color: inherit;
    text-align: inherit;
    text-decoration: none;
    appearance: none;
  }
  :where(svg[data-scope]:dir(rtl)) {
    transform: var(--self-mirror, none);
  }
  :where([data-scope][data-part]:focus-visible) {
    outline-style: solid;
  }`;

/** The motions STYLES.md names. Under reduced motion nothing loops. */
const MOTION = `@keyframes self-pulse {
  from { box-shadow: 0 0 0 0 var(--fx-color); }
  to { box-shadow: 0 0 0 var(--fx-spread, 6px) transparent; }
}
@keyframes self-spin {
  to { transform: rotate(1turn); }
}
@keyframes self-wave {
  from { background-position: 0 0, 0 0, 100% 0; }
  to { background-position: 0 0, 0 0, 0 0; }
}
@keyframes self-wave-text {
  from { background-position: 100% 0; }
  to { background-position: 0 0; }
}`;
const STILL = `  @media (prefers-reduced-motion: reduce) {
    :where([data-scope]) {
      animation: none !important;
    }
  }`;

/** Last in the layer, so it wins over any part's line height: Firefox clips a native select's
 * text to its line box, and a line of 1em would cut descenders and accents. Chromium and Safari
 * center the text in the box whatever the line height, so normal changes nothing there. */
const NATIVE_TEXT = `  /* native controls that draw their own text */
  :where(select[data-scope]) {
    line-height: normal;
  }`;

/**
 * A pattern with parts, read as a component so it is drawn the same way: its scope is its name, its parts are boxes,
 * slots and the components it holds, and a state with a look is one the app declares on its outermost part, as
 * data-<state>. A pattern has no axes, no semantics of its own and no words; what it holds brings those.
 */
export function patternAsDef(pattern) {
  const states = (pattern.states ?? []).filter((s) => s.look).map((s) => ({ state: s.state, trigger: "declared", look: s.look }));
  return { name: pattern.name, description: pattern.description, grounds: pattern.grounds, anatomy: pattern.anatomy, base: pattern.base ?? {}, conditions: pattern.conditions, states, examples: pattern.examples, pattern: true };
}

/** components.css: every component the definition has, core first, then each extension. */
export function componentsCss(defs, header, after = "") {
  const grounds = new Set(defs.flatMap((d) => d.grounds ?? []));
  const bodies = [];
  const held = [];
  for (const def of defs) {
    const { css, held: h } = componentCss(def, componentRules(def, { grounds }));
    bodies.push(`  /* ${def.name} */\n${css}`);
    if (h) held.push(`  /* ${def.name}: where it places what it holds */\n${h}`);
  }
  return `${header}${MOTION}\n\n@layer self.components {\n${RESET}\n${STILL}\n\n${bodies.join("\n\n")}\n\n${held.join("\n\n")}\n\n${after ? `${after}\n\n` : ""}${NATIVE_TEXT}\n}\n`;
}
