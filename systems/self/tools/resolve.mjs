// Resolves an interface of this design system to values. Tooling, not part of the definition: plain Node 20 or later,
// no dependencies.
//
//   node systems/self/tools/resolve.mjs examples/latency-review.interface.json      prints its resolved specification
//   node systems/self/tools/resolve.mjs <interface> --mode dark --density roomy      in another context than its own
//   node systems/self/tools/resolve.mjs --write                                      writes examples/<name>.resolved.json
//                                                                                    for every examples/*.interface.json
//
// A path is read from the system's folder. The check (tools/check.mjs) loads the system, runs the same resolution in
// every mode and density, and fails when a committed resolved file differs from what this writes.
//
// Resolution follows the definitions and adds nothing: the token resolver file for the context, each component's
// resolution order (schemas/components.schema.json), a pattern's base, conditions and states, and the specification's
// derivations (a mix, a translucent color, `current`, `ground`). A missing or unknown reference is a problem, never a guess.

/* ---------------------------------------------------------------- colors */
const hex2 = (n) => Math.round(n * 255).toString(16).padStart(2, "0");
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const alphaOf = (h) => (h.length === 9 ? parseInt(h.slice(7, 9), 16) / 255 : 1);
const lum = (h) => {
  const [r, g, b] = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG 2 contrast ratio of two opaque colors written #rrggbb. */
/** The ground a fill counts as for "lies on": the Room's tint is its opaque baseline, color-bg (STYLES.md, Desk and Room). */
export const groundOf = (token) => (token === "color-room" ? "color-bg" : token);
export const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** `a` moved toward `b` by the share `p`, in sRGB: the specification's mix. Both opaque, #rrggbb. */
export const mixHex = (a, b, p) => "#" + rgb(a).map((x, i) => Math.round(x * (1 - p) + rgb(b)[i] * p).toString(16).padStart(2, "0")).join("");
/** A color laid over an opaque one: #rrggbbaa over #rrggbb. */
const overHex = (top, base) => mixHex(base, top.slice(0, 7), alphaOf(top));
/** A token's color value as #rrggbb, or #rrggbbaa when it has an alpha. */
const colorHex = (c) => "#" + c.components.map(hex2).join("") + (c.alpha === undefined ? "" : hex2(c.alpha));

/** The minimum contrast of what a part draws, by part type (STYLES.md, Contrast). */
export const MINIMUM = { text: 4.5, slot: 4.5, icon: 3, line: 3 };

/* ---------------------------------------------------------------- looks */
const ref = (v) => (typeof v === "string" && /^\{[^{}]+\}$/.test(v) ? v.slice(1, -1) : null);

/**
 * One look of a component or pattern, resolved in the order components.schema.json states: the base; each axis's
 * chosen value; that value's look on the ground; the active condition; then each active state, in the file's order,
 * with what it takes from an earlier state (`as`) and what it turns off (`suppresses`), and the chosen values' looks
 * for that state and on that ground. A pattern has no axes, so it is its base, its condition and its state.
 *
 * Returns { part: { property: value } }, with every var: and `ground` replaced. With `trace`, each value is
 * { written, from, var? }: the value after replacement, the look that set it, and the var it came through.
 * Names of vars no chosen value sets are added to `unset`, and left in place.
 */
export function lookOf(def, { picks = {}, states = [], ground, condition = null, trace = false, unset = new Set() } = {}) {
  const axes = def.axes ?? [];
  const out = Object.fromEntries((def.anatomy ?? []).map((p) => [p.part, {}]));
  const g = ref(ground);
  const apply = (look, from) => {
    if (!look) return;
    for (const part in look) {
      out[part] ??= {};
      if (!trace) Object.assign(out[part], look[part]);
      else for (const [k, v] of Object.entries(look[part])) out[part][k] = { v, from };
    }
  };
  const chosenAxes = axes.map((ax) => [ax, picks[ax.axis] ?? ax.default, ax.values[picks[ax.axis] ?? ax.default]]);
  apply(def.base, "base");
  for (const [ax, v, value] of chosenAxes) apply(value?.look, `${ax.axis} ${v}`);
  for (const [ax, v, value] of chosenAxes) apply(value?.["on-ground"]?.[ground]?.look, `${ax.axis} ${v} on ${g}`);
  for (const x of def.conditions ?? []) if (x.condition === condition) apply(x.look, `condition ${x.condition}`);
  const on = new Set(states);
  for (const s of def.states ?? []) if (on.has(s.state)) for (const x of s.suppresses ?? []) on.delete(x);
  for (const s of def.states ?? []) {
    if (!on.has(s.state)) continue;
    for (const n of s.as ? [s.as, s.state] : [s.state]) {
      apply(def.states.find((x) => x.state === n).look, `state ${n}`);
      for (const [ax, v, value] of chosenAxes) apply(value?.states?.[n], `${ax.axis} ${v} when ${n}`);
      for (const [ax, v, value] of chosenAxes) apply(value?.["on-ground"]?.[ground]?.states?.[n], `${ax.axis} ${v} on ${g} when ${n}`);
    }
  }
  const vars = Object.assign({}, ...chosenAxes.map(([, , value]) => value?.vars ?? {}));
  const substitute = (v, seen) => {
    if (typeof v === "string") {
      if (v === "ground") return ground;
      if (v.startsWith("var:")) {
        const to = vars[v.slice(4)];
        if (to === undefined) return unset.add(v.slice(4)), v;
        seen?.push(v.slice(4));
        return substitute(to, seen);
      }
      return v;
    }
    if (Array.isArray(v)) return v.map((x) => substitute(x, seen));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, substitute(x, seen)]));
    return v;
  };
  // Most values are plain words or token references, which substitute leaves as they are: only the rest are written.
  const plain = (x) => typeof x !== "object" && (typeof x !== "string" || (x !== "ground" && !x.startsWith("var:")));
  for (const style of Object.values(out)) {
    for (const k in style) {
      const x = style[k];
      if (!trace) {
        if (!plain(x)) style[k] = substitute(x);
      } else {
        const seen = [];
        const written = substitute(x.v, seen);
        style[k] = { written, from: x.from, ...(seen.length ? { var: seen[0] } : {}) };
      }
    }
  }
  return out;
}

/** The chosen value of each axis: the defaults, the caller's picks, then the first derive rule that holds per axis. */
export function picksOf(def, given = {}, inputs = {}) {
  const out = Object.fromEntries((def.axes ?? []).map((ax) => [ax.axis, ax.default]));
  Object.assign(out, given);
  const axisNames = (def.axes ?? []).map((ax) => ax.axis);
  const holds = (when) =>
    Object.entries(when).every(([k, want]) => {
      if (axisNames.includes(k)) return out[k] === want;
      const v = inputs[k] ?? def.inputs?.[k]?.default;
      if (want && typeof want === "object") return typeof v === "number" && (want.min === undefined || v >= want.min) && (want.below === undefined || v < want.below);
      return v === want;
    });
  const set = new Set(Object.keys(given));
  const derived = [];
  for (const rule of def.derive ?? []) if (!set.has(rule.axis) && holds(rule.when)) {
    out[rule.axis] = rule.value;
    set.add(rule.axis);
    derived.push(rule.axis);
  }
  return { picks: out, derived };
}

/* ---------------------------------------------------------------- interfaces */
/**
 * Resolves one interface in a context of the token resolver (`{ mode, density }`; absent modifiers take their
 * defaults). `system` is what the check loads: { name, version, sets: [{ combo, tokens, defs }], defaults,
 * components: Map, patterns: Map }.
 *
 * Returns { spec, problems }. `spec` is the resolved specification: the interface's tree with every node's picks,
 * ground and parts resolved at rest, and the properties its states, conditions and per-repetition axes change.
 * `problems` lists what cannot be resolved or does not hold: an unknown token, a var no choice sets, an item on a
 * ground it does not list, a color that misses its contrast minimum on what lies under it.
 */
export function resolveInterface(system, iface, context = iface.context ?? {}) {
  const problems = [];
  const combo = { ...system.defaults, ...context };
  const set = system.sets.find((s) => Object.entries(combo).every(([k, v]) => s.combo[k] === v));
  if (!set) return { spec: null, problems: [`no token set for ${JSON.stringify(combo)}`] };

  // A token's value, in the form a platform reads, with the aliases it went through.
  const token = (name, where) => {
    const def = set.defs[name];
    if (!def) {
      problems.push(`${where}: {${name}} is not a token`);
      return { value: null, token: name };
    }
    const via = [];
    for (let d = def; d && ref(d.$value); d = set.defs[ref(d.$value)]) via.push(ref(d.$value));
    return { value: plain(def.$type, set.tokens[name]), token: name, ...(via.length ? { via } : {}) };
  };
  const plain = (type, v) => {
    if (type === "color") return colorHex(v);
    if (type === "shadow") return { ...v, color: v.color && (ref(v.color) ? colorHex(set.tokens[ref(v.color)]) : colorHex(v.color)) };
    return v;
  };
  // Every token reference anywhere in a written value, resolved.
  const deep = (v, where, used) => {
    const r = ref(v);
    if (r) {
      const t = token(r, where);
      used.push(r);
      return t.value;
    }
    if (Array.isArray(v)) return v.map((x) => deep(x, where, used));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, where, used)]));
    return v;
  };
  // A color as written in a look: a token, transparent, current (the foreground it inherits), a mix or a translucent color.
  const color = (w, inherited, where) => {
    if (w === "transparent") return { value: "transparent" };
    if (w === "current") return { value: inherited?.value ?? null, current: inherited?.token ?? inherited?.current ?? null };
    if (ref(w)) return token(ref(w), where);
    if (w && w.mix) {
      const [a, b] = w.mix.slice(0, 2).map((x) => color(x, inherited, where).value);
      return { value: a && b && a !== "transparent" && b !== "transparent" ? mixHex(a.slice(0, 7), b.slice(0, 7), w.mix[2]) : null, mix: w.mix };
    }
    if (w && w.alpha) {
      const c = color(w.alpha[0], inherited, where).value;
      return { value: c ? c.slice(0, 7) + hex2(w.alpha[1]) : null, alpha: w.alpha };
    }
    return { value: null };
  };
  const COLOR_PROPS = new Set(["fill", "foreground", "color", "stroke", "border-color", "ring-color", "inset-ring-color", "effect-color", "border-block-start-color", "border-block-end-color", "border-inline-start-color", "border-inline-end-color"]);
  // One property, resolved: { value, token?, via?, mix?, alpha?, current?, var?, from }.
  const property = (prop, x, inherited, where, messages) => {
    const tail = { from: x.from, ...(x.var ? { var: x.var } : {}) };
    // What a text says: words, a message of the catalog by id, or {input} placeholders the app fills. Never a token.
    if (prop === "content") {
      const id = String(x.written).match(/^message:(.+)$/)?.[1];
      if (id && messages?.[id] === undefined) problems.push(`${where} content: message ${id} is not in its messages`);
      return id ? { value: messages?.[id] ?? null, message: id, ...tail } : { value: x.written, ...tail };
    }
    if (COLOR_PROPS.has(prop) && (typeof x.written === "string" || x.written?.mix || x.written?.alpha)) return { ...color(x.written, inherited, `${where} ${prop}`), ...tail };
    if (ref(x.written)) return { ...token(ref(x.written), `${where} ${prop}`), ...tail };
    const used = [];
    const value = deep(x.written, `${where} ${prop}`, used);
    return { value, ...(used.length ? { tokens: used } : {}), ...tail };
  };

  const node = (item, env, path) => {
    if (typeof item === "string") return { text: item };
    const kind = item.component !== undefined ? "component" : "pattern";
    const name = item[kind];
    const def = kind === "component" ? system.components.get(name) : system.patterns.get(name)?.p;
    if (!def) return problems.push(`${path}: ${name} is not a ${kind}`), { [kind]: name };
    const file = system.files?.[`${kind}s`]?.[name] ?? `${kind}s/${name}.json`;
    const perAxes = (def.axes ?? []).filter((ax) => ax.per);
    const { picks, derived } = picksOf(def, item.picks, item.inputs);
    const at = { ...picks };
    for (const ax of perAxes) delete picks[ax.axis];
    if (!(def.grounds ?? []).includes(`{${env.ground}}`)) problems.push(`${path}: ${name} lies on ${env.ground}, which is not one of its grounds (${(def.grounds ?? []).map(ref).join(", ")})`);
    const ground = `{${env.ground}}`;
    const unset = new Set();
    const states = item.state ? [item.state] : [];
    const rest = lookOf(def, { picks: at, states, ground, trace: true, unset });
    for (const n of unset) problems.push(`${path}: var:${n} is used, but ${name} with these choices sets no ${n}`);

    // Which parts are there: every part that is not optional, the optional ones shown, and nothing inside an absent one.
    const shown = new Set([...(item.show ?? []), ...(def.axes ?? []).flatMap((ax) => ax.values[at[ax.axis]]?.requires ?? [])]);
    const parts = Object.fromEntries((def.anatomy ?? []).map((p) => [p.part, p]));
    const present = (p) => (!p.optional || shown.has(p.part)) && (!p.in || present(parts[p.in]));
    const forParts = (look, base) => {
      // Resolves each present part's properties in reading order, so a part's `current` reads its box's foreground.
      const out = {};
      for (const p of def.anatomy ?? []) {
        if (!present(p) || !look[p.part] || !Object.keys(look[p.part]).length) continue;
        const box = p.in ? out[p.in]?.foreground ?? base?.[p.in]?.foreground : env.fg;
        const where = `${path} ${p.part}`;
        const style = {};
        // A box's foreground is resolved first: its other colors' `current` reads it, as its parts' do.
        if (look[p.part].foreground) style.foreground = property("foreground", look[p.part].foreground, box, where, def.messages);
        const own = style.foreground ?? box;
        for (const [k, x] of Object.entries(look[p.part])) if (k !== "foreground") style[k] = property(k, x, k === "color" || k === "stroke" ? box : own, where, def.messages);
        out[p.part] = Object.fromEntries(Object.keys(look[p.part]).map((k) => [k, style[k]]));
      }
      return out;
    };
    const resolvedParts = forParts(rest);
    for (const [part, style] of Object.entries(resolvedParts)) {
      const words = item.text?.[part];
      if (words !== undefined && parts[part].type !== "component") style.text = words;
    }

    // What changes from rest: in each state, each condition, each value of a per-repetition axis.
    const changes = (look) => {
      const out = {};
      for (const [part, style] of Object.entries(look)) {
        const diff = Object.fromEntries(Object.entries(style).filter(([k, x]) => JSON.stringify(x) !== JSON.stringify(rest[part]?.[k])));
        if (Object.keys(diff).length) out[part] = diff;
      }
      const resolved = forParts(Object.fromEntries(Object.keys(out).map((part) => [part, { ...rest[part], ...out[part] }])), resolvedParts);
      return Object.fromEntries(Object.entries(out).filter(([part]) => resolved[part]).map(([part, diff]) => [part, Object.fromEntries(Object.keys(diff).map((k) => [k, resolved[part][k]]))]));
    };
    const stateChanges = {};
    for (const s of def.states ?? []) {
      if (states.includes(s.state)) continue;
      const delta = changes(lookOf(def, { picks: at, states: [...states, s.state], ground, trace: true }));
      if (Object.keys(delta).length) stateChanges[s.state] = delta;
    }
    const conditionChanges = {};
    for (const x of def.conditions ?? []) {
      const delta = changes(lookOf(def, { picks: at, states, ground, condition: x.condition, trace: true }));
      if (Object.keys(delta).length) conditionChanges[x.condition] = { when: x.when, changes: delta };
    }
    const perChanges = {};
    for (const ax of perAxes) {
      perChanges[ax.axis] = { per: ax.per, default: ax.default, values: {} };
      for (const v of Object.keys(ax.values)) {
        if (v === ax.default) continue;
        perChanges[ax.axis].values[v] = changes(lookOf(def, { picks: { ...at, [ax.axis]: v }, states, ground, trace: true }));
      }
    }

    // Contrast at rest: each text, icon and line, and each slot that holds plain text, on what lies under it.
    const exempt = states.some((s) => def.states.find((x) => x.state === s)?.contrast === "exempt");
    const fillOf = (part) => resolvedParts[part]?.fill?.value;
    const under = (part) => {
      const layers = [];
      for (let box = parts[part].in; box; box = parts[box].in) {
        const f = fillOf(box);
        if (f && f !== "transparent") layers.unshift(f);
      }
      const all = [...env.fills, ...layers];
      let at = all.length - 1;
      while (at > 0 && all[at].length === 9) at--;
      return all.slice(at).reduce((acc, f) => (acc ? (f.length === 9 ? overHex(f, acc) : f) : f), null);
    };
    if (!exempt) {
      for (const p of def.anatomy ?? []) {
        if (!["text", "icon", "line", "slot"].includes(p.type) || !resolvedParts[p.part]) continue;
        const style = resolvedParts[p.part];
        if (style.visible?.value === false) continue;
        if (p.type === "slot" && !(item.fill?.[p.part] ?? []).some((x) => typeof x === "string") && item.text?.[p.part] === undefined) continue;
        const fg = (style[p.type === "line" ? "stroke" : "color"] ?? {}).value;
        const bg = under(p.part);
        if (!fg || !bg || fg === "transparent") continue;
        const ink = fg.length === 9 ? overHex(fg, bg.slice(0, 7)) : fg;
        const r = ratio(ink, bg.slice(0, 7));
        if (r < MINIMUM[p.type]) problems.push(`${path} ${p.part}: ${ink} on ${bg} is ${r.toFixed(2)}:1, minimum ${MINIMUM[p.type]}:1`);
      }
    }

    // What the node holds: its component parts, and what its slots are filled with, each on the ground under it.
    const envFor = (part) => {
      const fills = [];
      let groundToken = null;
      for (let box = parts[part].in; box; box = parts[box].in) {
        const f = resolvedParts[box]?.fill;
        if (!f || f.value === "transparent") continue;
        fills.unshift(f.value);
        if (!groundToken && f.value.length === 7) groundToken = f.token ? groundOf(f.token) : f.mix ? "a mix" : null;
      }
      let fg = null;
      for (let box = parts[part].in; box && !fg; box = parts[box].in) fg = resolvedParts[box]?.foreground ?? null;
      return { ground: groundToken ?? env.ground, fills: [...env.fills, ...fills], fg: fg ?? env.fg };
    };
    const holds = {};
    for (const p of def.anatomy ?? []) {
      if (p.type !== "component" || !present(p)) continue;
      const style = Object.fromEntries(Object.entries(rest[p.part] ?? {}).map(([k, x]) => [k, x.written]));
      const held = system.components.get(p.component);
      const words = item.text?.[p.part];
      const nameFrom = held?.["name-from"];
      holds[p.part] = node(
        {
          component: p.component,
          picks: { ...p.picks, ...style.picks },
          ...(style.state ? { state: style.state } : {}),
          ...(style.show ? { show: style.show } : {}),
          ...(words !== undefined && nameFrom ? { text: { [nameFrom]: words } } : {}),
        },
        envFor(p.part),
        `${path} > ${p.part}`,
      );
    }
    const fill = {};
    for (const [slot, items] of Object.entries(item.fill ?? {})) fill[slot] = items.map((x, i) => node(x, envFor(slot), `${path} > ${slot}[${i}]`));

    return {
      [kind]: name,
      file,
      ...(kind === "component" ? { picks, ...(derived.length ? { derived } : {}) } : {}),
      ...(item.state ? { state: item.state } : {}),
      ground: token(env.ground, `${path} ground`),
      parts: resolvedParts,
      ...(Object.keys(holds).length ? { holds } : {}),
      ...(Object.keys(fill).length ? { fill } : {}),
      ...(Object.keys(stateChanges).length ? { states: stateChanges } : {}),
      ...(Object.keys(conditionChanges).length ? { conditions: conditionChanges } : {}),
      ...(perAxes.length ? { per: perChanges } : {}),
    };
  };

  // The page is color-bg, with color-text as its foreground: what a frame lies on.
  const page = { ground: "color-bg", fills: [token("color-bg", "page").value], fg: token("color-text", "page") };
  const root = node(iface.root, page, "root");
  return {
    spec: {
      $schema: "../schemas/resolved.schema.json",
      name: iface.name,
      description: iface.description,
      system: system.name,
      version: system.version,
      written: iface.version,
      context: combo,
      root,
    },
    problems,
  };
}

/** JSON with every object or array short enough on one line, so a property reads as one line. Deterministic. */
export function format(value, indent = "") {
  const flat = JSON.stringify(value);
  if (value === null || typeof value !== "object" || flat.length + indent.length <= 140) return flat;
  const inner = indent + "  ";
  const lines = Array.isArray(value) ? value.map((v) => inner + format(v, inner)) : Object.entries(value).map(([k, v]) => `${inner}${JSON.stringify(k)}: ${format(v, inner)}`);
  return `${Array.isArray(value) ? "[" : "{"}\n${lines.join(",\n")}\n${indent}${Array.isArray(value) ? "]" : "}"}`;
}

/* ---------------------------------------------------------------- command */
// Run, not imported: the check is loaded once this module has finished loading, since the check imports it.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();

async function main() {
  const { readFileSync, writeFileSync, readdirSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { system, root } = await import("./check.mjs");
  const args = process.argv.slice(2);
  const option = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined);
  const files = args.includes("--write") ? readdirSync(join(root, "examples")).filter((f) => f.endsWith(".interface.json")).map((f) => `examples/${f}`) : args.filter((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
  if (!files.length) {
    console.error("usage: resolve.mjs <interface> [--mode <mode>] [--density <density>] | --write");
    process.exit(2);
  }
  let failed = false;
  for (const f of files) {
    const iface = JSON.parse(readFileSync(join(root, f), "utf8"));
    const context = { ...iface.context };
    for (const m of Object.keys(system.defaults)) if (option(m)) context[m] = option(m);
    const { spec, problems } = resolveInterface(system, iface, context);
    for (const p of problems) console.error(`${f}: ${p}`);
    failed ||= problems.length > 0;
    if (args.includes("--write")) {
      writeFileSync(join(root, f.replace(/\.interface\.json$/, ".resolved.json")), format(spec) + "\n");
      console.error(`wrote ${f.replace(/\.interface\.json$/, ".resolved.json")}`);
    } else process.stdout.write(format(spec) + "\n");
  }
  process.exit(failed ? 1 : 0);
}
