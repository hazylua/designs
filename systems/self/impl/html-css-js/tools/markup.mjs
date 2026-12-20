// The HTML SELF Web's components.css styles, written for one use of a component: its parts as elements, its axis values
// and states as attributes, its words, icons and held components. Tooling, not part of the definition: plain Node 20
// or later, no dependencies. The generator writes the component page with it, and the tests the pages they compare.
//
// An app writes the same markup by hand or from a template; this is the reference for its shape.
import { lookOf } from "../../../tools/resolve.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (a) =>
  Object.entries(a)
    .filter(([, v]) => v !== undefined && v !== false && v !== null)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join("");

/** Words a part says when nothing gives it its own, as the preview's samples. */
const SAMPLE = { label: "Save", iconLabel: "Close", text: "Saved three values.", word: "Live", title: "Could not refresh", message: "The last good values stay on screen.", detail: "metrics.internal:443" };
const fillIn = (template, inputs) => template.replace(/\{([a-z][a-z0-9-]*)\}/g, (_, k) => (inputs[k] === undefined ? k : String(inputs[k])));

/**
 * The HTML of one use of a component.
 *   defs     every component definition by name
 *   icons    the icon catalog (icons/catalog.json), for each glyph's shape
 *   use      { picks, state, states, show, text, fill, inputs, glyph, held, holds, per, override, ground }:
 *            what an example gives, plus `states` (several at once), `per` (a value for an axis that repeats per item,
 *            for every item), `held` (the holder's part this use is placed as), `holds` (a use for each held
 *            component, by part, as an example gives it) and `override` (a holder's words)
 *
 * A part that repeats over a list input is drawn once per item. An item that is a string is the words of the part, or
 * of the text parts directly in it. An item that is an object is, for a repeated component, a use of that component;
 * for a repeated box, its keys are an axis that repeats with that box (its value for this item), an input (a list for
 * a part that repeats inside it) or a part (its words in this item, or for a slot what is placed in it: a list of
 * uses and words; for an icon its glyph). An optional part an item gives words, a glyph or a fill is drawn for that
 * item. A part that repeats over a list the use does not
 * give is drawn three times.
 *
 * Every number input is written as a custom property of the same name on the outermost part, which components.css
 * reads where an extent or a place follows an input (a meter's fill, a slider's thumb). A list whose items set a count
 * of columns is written as --<list>-count, its length.
 */
export function markup(name, use, env) {
  const def = env.defs.get(name);
  if (!def) throw new Error(`no component ${name}`);
  const { anatomy } = def;
  const axes = def.axes ?? [];
  const defaults = Object.fromEntries(axes.map((ax) => [ax.axis, ax.default]));
  const picks = { ...defaults, ...(use.picks ?? {}) };
  const inputDefaults = Object.fromEntries(Object.entries(def.inputs ?? {}).filter(([, i]) => i.default !== undefined).map(([k, i]) => [k, i.default]));
  const inputs = { ...inputDefaults, ...(use.inputs ?? {}) };
  const states = [...(use.states ?? []), ...(use.state ? [use.state] : [])];
  const look = lookOf(def, { picks, states, ground: use.ground });
  const required = new Set([...axes.flatMap((ax) => ax.values[picks[ax.axis]]?.requires ?? []), ...(use.show ?? [])]);
  // An optional part shows where the use asks for it, or where an item of a list gives it words or fills it.
  // An optional box shows too where an item gives words to a part inside it, as a count's badge for its number.
  const given = (part, sc) => sc.text?.[part] !== undefined || sc.fill?.[part] !== undefined || sc.glyphs?.[part] !== undefined || anatomy.some((x) => x.in === part && given(x.part, sc));
  const present = (p, sc = {}) => !p.optional || required.has(p.part) || given(p.part, sc);
  const iconOnly = axes.some((ax) => (ax.values[picks[ax.axis]]?.requires ?? []).some((r) => anatomy.find((p) => p.part === r)?.type === "icon"));
  const named = def["name-from"] === "context" ? anatomy.find((p) => p.type === "text")?.part : def["name-from"];
  const statesOn = (part) => Object.fromEntries(states.filter((s) => (def.states.find((x) => x.state === s)?.on ?? null) === (part === root ? null : part)).map((s) => [`data-${s}`, true]));
  const root = anatomy.find((p) => !p.in).part;
  const semantic = Object.values(def.semantics ?? {})[0];
  // Inside a button or a link only phrasing content is allowed, and nothing interactive: every part there is a span,
  // a held button too, and CSS gives each its display.
  const phrasing = Boolean(env.phrasing);
  const inButton = phrasing || semantic?.role === "button" || semantic?.role === "link";
  const inner = { ...env, phrasing: inButton };

  const words = (p, s, sc) => {
    if (sc.text?.[p.part] !== undefined) return sc.text[p.part];
    if (sc.said !== undefined) return sc.said;
    if (use.override !== undefined && p.part === named) return use.override;
    if (use.text?.[p.part] !== undefined) return use.text[p.part];
    const content = s.content ?? p.content;
    if (content?.startsWith("message:")) return fillIn(def.messages?.[content.slice(8)] ?? content.slice(8), inputs);
    if (content !== undefined) return fillIn(content, inputs);
    if (SAMPLE[p.part] !== undefined) return SAMPLE[p.part];
    if (p.part === def["name-from"]) return iconOnly ? SAMPLE.iconLabel : SAMPLE.label;
    return SAMPLE.text;
  };

  // Lists whose length sets a count of columns: a part's columns repeat one per item.
  const counted = [...new Set(Object.values(look).flatMap((s) => (Array.isArray(s?.columns?.tracks) ? s.columns.tracks.filter((t) => t?.repeat).map((t) => t.repeat) : [])))];
  const own = (p, extra = {}) => ({ "data-scope": name, "data-part": p.part, ...extra });
  const perAxis = (part) => axes.filter((ax) => ax.per === part);
  // One list can repeat several parts, as a table's columns repeat its header cells and its totals: an item gives the
  // axes of each, and each part takes its own.
  const sharesList = (x, k) => axes.some((ax) => ax.axis === k && ax.per && anatomy.find((p) => p.part === ax.per)?.repeat === x.repeat);
  // What one item of a list says to the parts drawn for it: `text` by part, `inputs` for lists inside it, `per` for
  // its own axes. A string item is `said`, the words of the part or of the text parts directly in it.
  const scopeOf = (x, item, sc) => {
    if (typeof item !== "object" || item === null) return { ...sc, said: String(item) };
    const out = { text: { ...sc.text }, fill: { ...sc.fill }, glyphs: { ...sc.glyphs }, inputs: { ...sc.inputs }, per: {} };
    for (const [k, v] of Object.entries(item)) {
      if (perAxis(x.part).some((ax) => ax.axis === k) || sharesList(x, k)) out.per[k] = v;
      else if (def.inputs?.[k]) out.inputs[k] = v;
      else if (anatomy.some((p) => p.part === k && p.type === "slot") && Array.isArray(v)) out.fill[k] = v;
      else if (anatomy.some((p) => p.part === k && p.type === "icon")) out.glyphs[k] = v;
      else if (anatomy.some((p) => p.part === k)) out.text[k] = v;
      else throw new Error(`${name}: an item of ${x.repeat} gives ${k}, which is no axis of ${x.part}, input or part`);
    }
    return out;
  };
  const listOf = (key, sc) => {
    const list = sc.inputs?.[key] ?? inputs[key];
    return Array.isArray(list) ? list : null;
  };
  // An item's own value of an axis that repeats with it changes what that item holds, such as a timeline event's tone
  // picking its marker's: those parts draw from the look with the item's values.
  const lookFor = (sc) => {
    const per = { ...(use.per ?? {}), ...(sc.per ?? {}) };
    return Object.keys(per).length ? lookOf(def, { picks: { ...picks, ...per }, states, ground: use.ground }) : look;
  };
  const draw = (p, sc = {}) => {
    const s = lookFor(sc)[p.part] ?? {};
    // `said` reaches only the part it was given to and the text parts directly in it.
    const passOn = (x) => (x.type === "text" ? sc : { ...sc, said: undefined });
    if (p.type === "box") {
      const children = anatomy.filter((x) => x.in === p.part && present(x, sc));
      const inside = children
        .flatMap((x) => {
          if (!x.repeat) return [draw(x, passOn(x))];
          const list = listOf(x.repeat, sc);
          const base = { ...sc, said: undefined, per: undefined };
          if (!list || !["text", "component", "box"].includes(x.type)) return [draw(x, base), draw(x, base), draw(x, base)];
          if (x.type === "component") return list.map((item) => draw(x, typeof item === "object" && item !== null ? { ...base, item } : { ...base, said: String(item) }));
          return list.map((item) => draw(x, scopeOf(x, item, base)));
        })
        .join("");
      const isRoot = p.part === root;
      const tag = phrasing ? "span" : isRoot ? (semantic?.role === "button" ? "button" : semantic?.role === "link" ? "a" : "div") : inButton ? "span" : "div";
      const numbers = isRoot
        ? [
            ...Object.entries(inputs).filter(([k, v]) => typeof v === "number" && ["number", "integer"].includes(def.inputs?.[k]?.type)),
            ...counted.filter((k) => Array.isArray(inputs[k])).map((k) => [`${k}-count`, inputs[k].length]),
          ]
        : [];
      const a = own(p, {
        ...(isRoot ? Object.fromEntries(Object.entries(use.picks ?? {}).filter(([k]) => !axes.find((ax) => ax.axis === k)?.per).map(([k, v]) => [`data-${k}`, v])) : {}),
        ...(isRoot && use.held ? { "data-held": use.held } : {}),
        ...(isRoot && tag === "button" ? { type: "button" } : {}),
        ...(isRoot && tag === "a" ? { href: "#" } : {}),
        ...(isRoot && semantic?.role && !["button", "link", "none"].includes(semantic.role) ? { role: semantic.role } : {}),
        ...(p.surface ? { "data-surface": p.surface } : {}),
        ...statesOn(p.part),
        ...Object.fromEntries(Object.entries({ ...(use.per ?? {}), ...(sc.per ?? {}) }).filter(([k]) => axes.find((ax) => ax.axis === k)?.per === p.part).map(([k, v]) => [`data-${k}`, v])),
        ...(numbers.length ? { style: numbers.map(([k, v]) => `--${k}: ${v}`).join("; ") } : {}),
      });
      return `<${tag}${attrs(a)}>${inside}</${tag}>`;
    }
    if (p.type === "slot") {
      // A slot that takes text says the words a use gives it, where nothing is placed in it.
      const said = sc.text?.[p.part] ?? use.text?.[p.part];
      const items = sc.fill?.[p.part] ?? use.fill?.[p.part] ?? (said !== undefined && p.accepts?.text ? [said] : undefined);
      const inside = (items ?? []).map((item) => (typeof item === "string" ? esc(item) : item.component ? markup(item.component, item, inner) : "")).join("");
      const tag = inButton ? "span" : "div";
      return `<${tag}${attrs(own(p))}>${inside}</${tag}>`;
    }
    if (p.type === "text") return `<span${attrs(own(p, { dir: s.direction === "ltr" ? "ltr" : undefined, ...statesOn(p.part) }))}>${esc(words(p, s, sc))}</span>`;
    if (p.type === "icon") return iconSvg(env.icons, sc.glyphs?.[p.part] ?? ((p.part === "icon" || p.part === "glyph") && use.glyph ? use.glyph : s.glyph), own(p));
    if (p.type === "line") return lineSvg(s, inputs, own(p));
    if (p.type === "component") {
      const content = s.content ?? p.content;
      const said2 = sc.text?.[p.part] ?? sc.said ?? use.text?.[p.part] ?? (content === undefined ? undefined : content.startsWith("message:") ? fillIn(def.messages?.[content.slice(8)] ?? content.slice(8), inputs) : fillIn(content, inputs));
      // What the use gives this held component (an item of its list, or `holds`) adds to what the holder's look picks.
      const given = sc.item ?? use.holds?.[p.part] ?? {};
      const picks = { ...(p.picks ?? {}), ...(s.picks ?? {}), ...(given.picks ?? {}) };
      return markup(p.component, { ...given, picks, state: given.state ?? s.state, show: [...(s.show ?? []), ...(given.show ?? [])], glyph: given.glyph ?? s.glyph, override: sc.item ? undefined : said2, held: `${name}.${p.part}` }, inner);
    }
    return "";
  };
  return draw(anatomy.find((p) => p.part === root));
}

/** One glyph from the catalog, drawn as the preview draws it: a fixed stroke whatever its size. */
export function iconSvg(icons, glyph, a) {
  const g = icons.glyphs[glyph] ?? icons.glyphs.x;
  const grid = icons.grid ?? 24;
  // The stroke is a token, so it is set as a style: an SVG attribute cannot read a custom property.
  const paint = g?.fill ? `fill="currentColor" stroke="none"` : `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width: var(--size-icon-stroke)"`;
  const body = (g?.nodes ?? []).map(([tag, at]) => `<${tag}${attrs(at)} ${paint}/>`).join("");
  return `<svg${attrs(a)} viewBox="0 0 ${grid} ${grid}" aria-hidden="true">${body}</svg>`;
}

/**
 * A line part over its values; a missing value breaks it. Where the component gives numeric ticks, as a chart's axis
 * does, the line is scaled to the ticks' range, so it reads against the axis drawn beside it; otherwise, as a spark,
 * to its values' own range.
 */
function lineSvg(s, inputs, a) {
  const values = Array.isArray(inputs.values) ? inputs.values : [4, 5, 4, 6, 5, 7, 8];
  const nums = values.filter((v) => typeof v === "number");
  const ticks = Array.isArray(inputs.ticks) ? inputs.ticks.map((t) => Number(String(t).replace(/[^\d.-]/g, ""))) : [];
  const range = ticks.length > 1 && ticks.every(Number.isFinite) ? ticks : nums;
  const [min, max] = [Math.min(...range), Math.max(...range)];
  const span = max - min || 1;
  const x = (i) => (values.length > 1 ? (i / (values.length - 1)) * 100 : 50);
  // Against an axis the ticks span the plot edge to edge; on its own the line keeps 8% clear of each edge.
  const y = range === ticks ? (v) => (1 - (v - min) / span) * 100 : (v) => 8 + (1 - (v - min) / span) * 84;
  const runs = [];
  values.forEach((v, i) => {
    if (typeof v !== "number") return runs.push(null);
    if (!runs.length || runs.at(-1) === null) runs.push([]);
    runs.at(-1).push([x(i), y(v)]);
  });
  // A step line holds each value until the next one: each point is followed by the next x at the same y.
  const stepped = (r) => r.flatMap((p, i) => (i && s.curve === "step" ? [[p[0], r[i - 1][1]], p] : [p]));
  const paths = runs.filter(Boolean).map(stepped);
  const pts = (r) => r.map(([px, py]) => `${px} ${py}`).join("L");
  const wash = s.wash ? paths.map((r) => `<path d="M${r[0][0]} 100L${pts(r)}L${r.at(-1)[0]} 100z" fill="currentColor" fill-opacity="${s.wash}" stroke="none"/>`).join("") : "";
  const width = typeof s["stroke-width"] === "number" ? s["stroke-width"] : 2;
  const strokes = paths.map((r) => `<path d="M${pts(r)}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="${s.join ?? "round"}" stroke-linecap="${s.cap ?? "round"}"${s.dash === "dashed" ? ' stroke-dasharray="4 3"' : ""} vector-effect="non-scaling-stroke"/>`).join("");
  return `<svg${attrs(a)} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${wash}${strokes}</svg>`;
}
