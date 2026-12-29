import { readFileSync } from "node:fs";
import { lookOf, picksOf } from "./resolve.mjs";

const messages = JSON.parse(readFileSync(new URL("check-messages.json", import.meta.url), "utf8"));
export const exampleMessage = (key, values) => messages[key].replace(/\{(\w+)\}/g, (_, name) => values[name]);

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);

export function isGiven(def, part, scope) {
  return scope.text?.[part] !== undefined || scope.fill?.[part] !== undefined || scope.glyphs?.[part] !== undefined || def.anatomy.some((x) => x.in === part && isGiven(def, x.part, scope));
}

export function scopeOf(def, part, item, scope = {}) {
  if (!isObject(item)) return { ...scope, said: String(item) };
  const axes = def.axes ?? [];
  const kind = (name, type) => def.anatomy.some((p) => p.part === name && (!type || p.type === type));
  const perItem = (name) => axes.some((ax) => ax.axis === name && ax.per && (ax.per === part.part || def.anatomy.find((p) => p.part === ax.per)?.repeat === part.repeat));
  const out = { text: { ...scope.text }, fill: { ...scope.fill }, glyphs: { ...scope.glyphs }, inputs: { ...scope.inputs }, per: {} };
  for (const [name, value] of Object.entries(item)) {
    if (perItem(name)) out.per[name] = value;
    else if (def.inputs?.[name]) out.inputs[name] = value;
    else if (kind(name, "slot") && Array.isArray(value)) out.fill[name] = value;
    else if (kind(name, "icon")) out.glyphs[name] = value;
    else if (kind(name)) out.text[name] = value;
    else throw new Error(`${def.name}: an item of ${part.repeat} gives ${name}, which is no axis of ${part.part}, input or part`);
  }
  return out;
}

const statesOf = (use) => [...(use.states ?? []), ...(use.state ? [use.state] : [])];

function listsAround(def, part) {
  const lists = [];
  for (let p = def.anatomy.find((x) => x.part === part); p; p = def.anatomy.find((x) => x.part === p.in)) if (p.repeat) lists.unshift(p.repeat);
  return lists;
}

function itemsOf(lists, holder) {
  const [list, ...rest] = lists;
  const items = holder?.[list];
  if (!Array.isArray(items)) return [];
  return rest.length ? items.flatMap((item) => itemsOf(rest, item)) : items;
}

const hasItem = (def, use, axis, value) => itemsOf(listsAround(def, axis.per), use.inputs).some((item) => (item?.[axis.axis] ?? axis.default) === value);

export function pointedAt(def, part, items) {
  const own = (def.axes ?? []).filter((ax) => ax.per === part.part);
  return Math.max(0, items.findIndex((item) => own.every((ax) => (item?.[ax.axis] ?? ax.default) === ax.default)));
}

function shows(def, use, name) {
  const { picks } = picksOf(def, use.picks, use.inputs);
  const required = new Set([...(def.axes ?? []).flatMap((ax) => ax.values[picks[ax.axis]]?.requires ?? []), ...(use.show ?? [])]);
  const look = lookOf(def, { picks, states: statesOf(use), ground: use.ground ?? def.grounds?.[0] });
  for (let p = def.anatomy.find((x) => x.part === name); p; p = def.anatomy.find((x) => x.part === p.in)) if ((p.optional && !required.has(p.part)) || look[p.part]?.visible === false) return false;
  return true;
}

const heldUses = (use) => (isObject(use) || Array.isArray(use) ? Object.values(use).flatMap((v) => [...(isObject(v) && v.component ? [v] : []), ...heldUses(v)]) : []);

function withItem(def, use, axis, value) {
  const inputs = structuredClone(use.inputs ?? {});
  let holder = inputs;
  const lists = listsAround(def, axis.per);
  for (const [depth, list] of lists.entries()) {
    const items = holder[list];
    if (!Array.isArray(items) || !items.length) return { ...use, per: { [axis.axis]: value } };
    if (depth < lists.length - 1) {
      holder = items.find((item) => Array.isArray(item?.[lists[depth + 1]])) ?? {};
      continue;
    }
    const words = def.anatomy.find((p) => p.in === axis.per && p.type === "text")?.part ?? axis.per;
    items[0] = isObject(items[0]) ? { ...items[0], [axis.axis]: value } : { [words]: items[0], [axis.axis]: value };
  }
  return { ...use, inputs };
}

const SHAPE = /^(direction|align|justify|gap|width|height|visible|padding|min-|max-|font|size)/;
const recolors = (axis) => {
  const values = Object.values(axis.values);
  const reshapes = values.some((v) => v.requires || Object.values(v.look ?? {}).some((look) => Object.keys(look).some((k) => SHAPE.test(k))));
  return !reshapes && values.some((v) => Object.values(v.vars ?? {}).some((x) => JSON.stringify(x).includes("{color-")));
};

const withoutName = ({ example, state, ...use }) => ({ ...use, states: statesOf({ state, states: use.states }) });

export function exampleFor(def, { picks = {}, state = null, per = {} } = {}) {
  const examples = def.examples ?? [];
  const [perAxis, perValue] = Object.entries(per)[0] ?? [];
  const axis = perAxis && def.axes.find((ax) => ax.axis === perAxis);
  const on = state && def.states.find((s) => s.state === state)?.on;
  const chosen = (use) => picksOf(def, use.picks, use.inputs).picks;
  const makes = (use) => Object.entries(picks).every(([k, v]) => chosen(use)[k] === v);
  const nested = Object.keys(picks).length && !examples.some(makes) && examples.find((ex) => heldUses(ex).some((use) => use.component === def.name && makes(use)));
  if (nested) return withoutName(nested);
  const weights = Object.fromEntries((def.axes ?? []).map((ax) => [ax.axis, recolors(ax) ? 1 : 3]));
  const score = (use) =>
    Object.entries(picks).reduce((sum, [k, v]) => sum + (chosen(use)[k] === v ? weights[k] : 0), 0) +
    (state && statesOf(use).includes(state) ? 1 : 0) +
    (on && shows(def, use, on) ? 1 : 0) +
    (axis && hasItem(def, use, axis, perValue) ? 1 : 0);
  const best = examples.reduce((a, b) => (score(b) > score(a) ? b : a), examples[0]) ?? {};
  const own = statesOf(best);
  const { states, ...use } = withoutName(best);
  const out = { ...use, picks: { ...use.picks, ...picks }, states: state && !own.includes(state) ? [...own, state] : own };
  return axis && !hasItem(def, best, axis, perValue) ? withItem(def, out, axis, perValue) : out;
}

export function filledIn(def, use) {
  const all = [use, ...(def.examples ?? [])];
  const merged = (key) => Object.assign({}, ...all.map((x) => x[key]).reverse());
  return { ...use, text: merged("text"), inputs: merged("inputs"), fill: merged("fill"), holds: merged("holds"), glyph: all.find((x) => x.glyph)?.glyph };
}

export function variationsOf(def) {
  return [
    ...(def.axes ?? []).flatMap((ax) => Object.keys(ax.values).map((value) => ({ axis: ax, value, use: exampleFor(def, ax.per ? { per: { [ax.axis]: value } } : { picks: { [ax.axis]: value } }) }))),
    ...(def.states ?? []).map((s) => ({ state: s.state, use: exampleFor(def, { state: s.state }) })),
  ];
}

export function gapsOf(def, use, defs, icons, path = def.name) {
  const out = [];
  const gap = (key, values) => out.push(exampleMessage(key, { path, ...values }));
  const axes = def.axes ?? [];
  const defaults = Object.fromEntries(Object.entries(def.inputs ?? {}).filter(([, i]) => i.default !== undefined).map(([k, i]) => [k, i.default]));
  const inputs = { ...defaults, ...(use.inputs ?? {}) };
  const picks = { ...Object.fromEntries(axes.map((ax) => [ax.axis, ax.default])), ...(use.picks ?? {}) };
  const required = new Set([...axes.flatMap((ax) => ax.values[picks[ax.axis]]?.requires ?? []), ...(use.show ?? [])]);
  const named = def["name-from"] === "context" ? def.anatomy.find((p) => p.type === "text")?.part : def["name-from"];
  for (const p of def.anatomy) if (p.optional && !required.has(p.part) && isGiven(def, p.part, use)) gap("examples.notShown", { part: p.part });
  const looks = (scope) => lookOf(def, { picks: { ...picks, ...use.per, ...scope.per }, states: statesOf(use), ground: use.ground ?? def.grounds?.[0] });
  const wordsIn = (template, scope, part) => {
    const said = template.startsWith("message:") ? def.messages?.[template.slice(8)] ?? "" : template;
    for (const [, name] of said.matchAll(/\{([a-z][a-z0-9-]*)\}/g)) if (scope.inputs?.[name] === undefined && inputs[name] === undefined) gap("examples.input", { name, part });
  };
  const visit = (p, scope) => {
    const look = looks(scope)[p.part] ?? {};
    const drawn = def.anatomy.some((x) => x.draws === p.part);
    if (look.visible === false && !drawn) return;
    const content = look.content ?? p.content;
    if (p.type === "box") {
      for (const x of def.anatomy.filter((x) => x.in === p.part && (!x.optional || required.has(x.part) || isGiven(def, x.part, scope)))) {
        const inner = x.type === "text" ? scope : { ...scope, said: undefined };
        if (!x.repeat) visit(x, inner);
        else {
          const list = scope.inputs?.[x.repeat] ?? inputs[x.repeat];
          if (!Array.isArray(list)) {
            if (["text", "component", "box"].includes(x.type)) gap("examples.list", { name: x.repeat, part: x.part });
          } else for (const item of list) visit(x, x.type === "component" && isObject(item) ? { ...scope, said: undefined, per: undefined, item } : scopeOf(def, x, item, { ...scope, said: undefined, per: undefined }));
        }
      }
    } else if (p.type === "text") {
      if (scope.text?.[p.part] !== undefined || scope.said !== undefined || use.text?.[p.part] !== undefined || (use.override !== undefined && p.part === named)) return;
      if (content !== undefined && !drawn) wordsIn(content, scope, p.part);
      else gap("examples.words", { part: p.part });
    } else if (p.type === "line") {
      if (!Array.isArray(inputs[p.values ?? "values"])) gap("examples.values", { name: p.values ?? "values", part: p.part });
    } else if (p.type === "icon") {
      const glyph = scope.glyphs?.[p.part] ?? (["icon", "glyph"].includes(p.part) && use.glyph ? use.glyph : look.glyph);
      if (!icons.glyphs[glyph]) gap(glyph ? "examples.unknownGlyph" : "examples.glyph", { part: p.part, glyph });
    } else if (p.type === "slot") {
      for (const [i, item] of (scope.fill?.[p.part] ?? use.fill?.[p.part] ?? []).entries()) if (isObject(item) && defs.has(item.component)) out.push(...gapsOf(defs.get(item.component), item, defs, icons, `${path} > ${p.part}[${i}] ${item.component}`));
    } else if (p.type === "component" && defs.has(p.component)) {
      const given = scope.item ?? use.holds?.[p.part] ?? {};
      const said = scope.text?.[p.part] ?? scope.said ?? use.text?.[p.part];
      if (said === undefined && content !== undefined) wordsIn(content, scope, p.part);
      out.push(...gapsOf(defs.get(p.component), { ...given, picks: { ...p.picks, ...look.picks, ...given.picks }, state: given.state ?? look.state, show: [...(look.show ?? []), ...(given.show ?? [])], glyph: given.glyph ?? look.glyph, override: scope.item ? undefined : said ?? content }, defs, icons, `${path} > ${p.part}`));
    }
  };
  visit(def.anatomy.find((p) => !p.in), {});
  return [...new Set(out)];
}
