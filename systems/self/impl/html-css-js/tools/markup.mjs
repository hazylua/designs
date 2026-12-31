import { isGiven, pointedAt, scopeOf } from "../../../tools/example-reader.mjs";
import { lineMarks } from "../../../tools/line.mjs";
import { lookOf, picksOf } from "../../../tools/resolve.mjs";
import { composeIcon, composeWordmark } from "../../../tools/wordmark.mjs";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (a) =>
  Object.entries(a)
    .filter(([, v]) => v !== undefined && v !== false && v !== null)
    .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`))
    .join("");

const fillIn = (template, inputs) => template.replace(/\{([a-z][a-z0-9-]*)\}/g, (_, k) => (inputs[k] === undefined ? k : String(inputs[k])));

export function markup(name, use, env) {
  const def = env.defs.get(name);
  if (!def) throw new Error(`no component ${name}`);
  const { anatomy } = def;
  const axes = def.axes ?? [];
  const inputDefaults = Object.fromEntries(Object.entries(def.inputs ?? {}).filter(([, i]) => i.default !== undefined).map(([k, i]) => [k, i.default]));
  const inputs = { ...inputDefaults, ...(use.inputs ?? {}) };
  const { picks, derived } = picksOf(def, use.picks, inputs);
  const chosen = { ...(use.picks ?? {}), ...Object.fromEntries(derived.map((k) => [k, picks[k]])) };
  const states = [...(use.states ?? []), ...(use.state ? [use.state] : [])];
  const look = lookOf(def, { picks, states, ground: use.ground });
  const required = new Set([...axes.flatMap((ax) => ax.values[picks[ax.axis]]?.requires ?? []), ...(use.show ?? [])]);
  const present = (p, sc = {}) => !p.optional || required.has(p.part) || isGiven(def, p.part, sc);
  const named = def["name-from"] === "context" ? anatomy.find((p) => p.type === "text")?.part : def["name-from"];
  const statesOn = (part, sc) => Object.fromEntries((sc.pointed === false ? [] : states).filter((s) => (def.states.find((x) => x.state === s)?.on ?? null) === (part === root ? null : part)).map((s) => [`data-${s}`, true]));
  const root = anatomy.find((p) => !p.in).part;
  const semantic = Object.values(def.semantics ?? {})[0];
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
    return "";
  };

  const counted = [...new Set(Object.values(look).flatMap((s) => (Array.isArray(s?.columns?.tracks) ? s.columns.tracks.filter((t) => t?.repeat).map((t) => t.repeat) : [])))];
  const own = (p, extra = {}) => ({ "data-scope": name, "data-part": p.part, ...extra });
  const listOf = (key, sc) => {
    const list = sc.inputs?.[key] ?? inputs[key];
    return Array.isArray(list) ? list : null;
  };
  const lookFor = (sc) => {
    const per = { ...(use.per ?? {}), ...(sc.per ?? {}) };
    return Object.keys(per).length ? lookOf(def, { picks: { ...picks, ...per }, states, ground: use.ground }) : look;
  };
  const draw = (p, sc = {}) => {
    const s = lookFor(sc)[p.part] ?? {};
    const passOn = (x) => (x.type === "text" ? sc : { ...sc, said: undefined });
    if (p.type === "box") {
      const children = anatomy.filter((x) => x.in === p.part && present(x, sc));
      const inside = children
        .flatMap((x) => {
          if (!x.repeat) return [draw(x, passOn(x))];
          const list = listOf(x.repeat, sc);
          const base = { ...sc, said: undefined, per: undefined };
          if (!list || !["text", "component", "box"].includes(x.type)) return [draw(x, base), draw(x, base), draw(x, base)];
          const at = pointedAt(def, x, list);
          return list.map((item, i) => {
            const given = x.type !== "component" ? scopeOf(def, x, item, base) : typeof item === "object" && item !== null ? { ...base, item } : { ...base, said: String(item) };
            return draw(x, { ...given, pointed: base.pointed !== false && i === at });
          });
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
        ...(isRoot ? Object.fromEntries(Object.entries(chosen).filter(([k]) => !axes.find((ax) => ax.axis === k)?.per).map(([k, v]) => [`data-${k}`, v])) : {}),
        ...(isRoot && use.held ? { "data-held": use.held } : {}),
        ...(isRoot && tag === "button" ? { type: "button" } : {}),
        ...(isRoot && tag === "a" ? { href: "#" } : {}),
        ...(isRoot && semantic?.role && !["button", "link", "none"].includes(semantic.role) ? { role: semantic.role } : {}),
        ...(p.silent ? { "aria-hidden": "true" } : {}),
        ...(p.surface ? { "data-surface": p.surface } : {}),
        ...statesOn(p.part, sc),
        ...Object.fromEntries(Object.entries({ ...(use.per ?? {}), ...(sc.per ?? {}) }).filter(([k]) => axes.find((ax) => ax.axis === k)?.per === p.part).map(([k, v]) => [`data-${k}`, v])),
        ...(numbers.length ? { style: numbers.map(([k, v]) => `--${k}: ${v}`).join("; ") } : {}),
      });
      return `<${tag}${attrs(a)}>${inside}</${tag}>`;
    }
    if (p.type === "slot") {
      const said = sc.text?.[p.part] ?? use.text?.[p.part];
      const items = sc.fill?.[p.part] ?? use.fill?.[p.part] ?? (said !== undefined && p.accepts?.text ? [said] : undefined);
      const inside = (items ?? []).map((item) => (typeof item === "string" ? esc(item) : item.component ? markup(item.component, item, inner) : "")).join("");
      const tag = inButton ? "span" : "div";
      return `<${tag}${attrs(own(p))}>${inside}</${tag}>`;
    }
    if (p.type === "text") return `<span${attrs(own(p, { dir: s.direction === "ltr" ? "ltr" : undefined, ...statesOn(p.part, sc) }))}>${esc(words(p, s, sc))}</span>`;
    if (p.type === "icon") return (look[p.in]?.direction === "inline" ? "&#8288;" : "") + iconSvg(env.icons, sc.glyphs?.[p.part] ?? ((p.part === "icon" || p.part === "glyph") && use.glyph ? use.glyph : s.glyph), own(p));
    if (p.type === "drawing") {
      const text = anatomy.find((x) => x.part === p.draws);
      const { viewBox, shapes } = p.art ? composeIcon(env.wordmark, inputs.tool) : composeWordmark(words(text, lookFor(sc)[text.part] ?? {}, sc), env.wordmark);
      return `<svg${attrs(own(p, { viewBox, "aria-hidden": "true" }))}>${shapes.map((x) => `<path${attrs(own(x, { fill: "currentColor", ...(x.stroke ? { stroke: "currentColor", "stroke-width": x.stroke } : {}), d: x.d }))}/>`).join("")}</svg>`;
    }
    if (p.type === "line") return lineSvg(s, inputs[p.values ?? "values"] ?? [], inputs, own(p));
    if (p.type === "component") {
      const content = s.content ?? p.content;
      const said2 = sc.text?.[p.part] ?? sc.said ?? use.text?.[p.part] ?? (content === undefined ? undefined : content.startsWith("message:") ? fillIn(def.messages?.[content.slice(8)] ?? content.slice(8), inputs) : fillIn(content, inputs));
      const given = sc.item ?? use.holds?.[p.part] ?? {};
      const picks = { ...(p.picks ?? {}), ...(s.picks ?? {}), ...(given.picks ?? {}) };
      return markup(p.component, { ...given, picks, state: given.state ?? s.state, show: [...(s.show ?? []), ...(given.show ?? [])], glyph: given.glyph ?? s.glyph, override: sc.item ? undefined : said2, held: `${name}.${p.part}` }, inner);
    }
    return "";
  };
  return draw(anatomy.find((p) => p.part === root));
}

export function iconSvg(icons, glyph, a) {
  const g = icons.glyphs[glyph] ?? icons.glyphs.x;
  const grid = icons.grid ?? 24;
  const paint = g?.fill ? `fill="currentColor" stroke="none"` : `fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width: var(--size-icon-stroke)"`;
  const body = (g?.nodes ?? []).map(([tag, at]) => `<${tag}${attrs(at)} ${paint}/>`).join("");
  return `<svg${attrs(a)} viewBox="0 0 ${grid} ${grid}" aria-hidden="true">${body}</svg>`;
}

export function wordmarkMarkup(address, drawing) {
  const { viewBox, shapes } = composeWordmark(address, drawing);
  const part = (name) => `data-scope="wordmark" data-part="${name}"`;
  const paths = shapes.map((s) => `<path ${part(s.part)} fill="currentColor" d="${s.d}"/>`).join("");
  return `<svg ${part("mark")} viewBox="${viewBox}" aria-hidden="true">${paths}</svg><span ${part("name")} dir="ltr">${address}</span>`;
}

function lineSvg(s, values, inputs, a) {
  return `<svg${attrs(a)} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lineMarks(s, values, inputs)}</svg>`;
}
