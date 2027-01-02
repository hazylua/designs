import { readFileSync } from "node:fs";
import { join } from "node:path";

const FILE = "drawings/room.json";

export const loadDrawings = (root) => JSON.parse(readFileSync(join(root, FILE), "utf8"));

export function artNames(drawings) {
  const { above, height, width, drawings: sidebars } = drawings.sidebars;
  const out = new Map(Object.entries(drawings.art));
  for (const [name, d] of Object.entries(sidebars)) {
    out.set(`glyph-${name}`, { width: 20, height: 20, path: d.glyph });
    for (const kind of ["lines", "faint"]) out.set(`${kind}-${name}`, { width, height: height + above, above, path: d[kind] ?? "", sidebar: true });
  }
  return out;
}

export function unknownArts(names, defs) {
  const out = [];
  const walk = (v, where) => {
    if (!v || typeof v !== "object") return;
    if (typeof v.art === "string" && v.type === undefined && !names.has(v.art)) out.push({ where, art: v.art, file: FILE });
    for (const x of Object.values(v)) walk(x, where);
  };
  for (const { where, def } of defs) walk(def, where);
  return out;
}

export const px = (n) => Math.round(n * 100) / 100;
export const svgUrl = (viewBox, path, stretch) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='${viewBox.join(" ")}'${stretch ? " preserveAspectRatio='none'" : ""}%3E%3Cpath d='${path}'/%3E%3C/svg%3E")`;

export function artMaskLayer(a) {
  if (!a.path) return null;
  const url = svgUrl([0, -(a.above ?? 0), a.width, a.height], a.path, !a.repeat && !a.sidebar);
  if (a.repeat) return `${url} 0 0 / ${a.width}px ${a.height}px repeat-y`;
  if (a.sidebar) return `${url} 0 100% / ${a.width}px ${a.height}px no-repeat`;
  return `${url} 0 0 / 100% 100% no-repeat`;
}

export function artRootProperties(names) {
  return `:root{${[...names].map(([name, a]) => [name, artMaskLayer(a)]).filter(([, v]) => v).map(([name, v]) => `--art-${name}:${v}`).join(";")}}`;
}
