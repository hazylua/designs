// Chart geometry: plain functions, no framework and no DOM, so a server, a build step or any UI layer can draw the same marks.
// Every function works in a 100x100 box (the SVG's viewBox), so positions double as percentages for labels placed in HTML.
// Values are in time order, evenly spaced. A missing value is `null`: the line breaks there, because an honest chart does not
// draw through data it does not have. Mirroring in right-to-left locales is CSS (the marks flip, the text is laid out in HTML).

const isNumber = (v) => typeof v === "number" && Number.isFinite(v);

/** The position of index `i` of `n` along the time axis: 0 to 100. A single point sits in the middle. */
export const xAt = (i, n) => (n > 1 ? (i / (n - 1)) * 100 : 50);

/** The height of `value` in the box: 0 is the top, so the largest value has the smallest y. */
export const yAt = (value, min, max) => (max === min ? 50 : 100 - ((value - min) / (max - min)) * 100);

/** Clean axis values around [min, max]: steps of 1, 2, 2.5 or 5 times a power of ten, about `count` of them. */
export function niceTicks(min, max, count = 4) {
  if (min === max) {
    const pad = Math.abs(min) || 1;
    return niceTicks(min - pad, max + pad, count);
  }
  const rough = (max - min) / Math.max(1, count - 1);
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough);
  const start = Math.floor(min / step) * step;
  const ticks = [];
  for (let v = start; v < max + step * 0.999; v += step) ticks.push(Number(v.toFixed(10)));
  return ticks;
}

/** The scale of a chart: its ticks and the range they cover. `zero` keeps zero on the axis, as an area or a total should. */
export function chartScale(series, { zero = true, count = 4 } = {}) {
  const all = series.flatMap((s) => s.values).filter(isNumber);
  if (all.length === 0) return { min: 0, max: 1, ticks: [0, 1] };
  const low = zero ? Math.min(0, ...all) : Math.min(...all);
  const high = zero ? Math.max(0, ...all) : Math.max(...all);
  const ticks = niceTicks(low, high, count);
  return { min: ticks[0], max: ticks[ticks.length - 1], ticks };
}

/** Points of one series in the box; a missing value stays `null`. */
export const pointsOf = (values, min, max) => values.map((v, i) => (isNumber(v) ? { x: xAt(i, values.length), y: yAt(v, min, max) } : null));

/** Splits points into runs without gaps. */
function runs(points) {
  const out = [];
  let run = [];
  for (const p of points) {
    if (p) run.push(p);
    else if (run.length) {
      out.push(run);
      run = [];
    }
  }
  if (run.length) out.push(run);
  return out;
}

const round = (n) => Number(n.toFixed(2));

/** An SVG path through the points, broken at each gap. A lone point between gaps has no line: its value is in the table. */
export const linePath = (points) =>
  runs(points)
    .filter((run) => run.length > 1)
    .map((run) => run.map((p, i) => `${i ? "L" : "M"}${round(p.x)} ${round(p.y)}`).join(""))
    .join("");

/** The wash under a line, down to `base` (the height of the baseline in the box). */
export const areaPath = (points, base = 100) =>
  runs(points)
    .filter((run) => run.length > 1)
    .map((run) => `M${round(run[0].x)} ${round(base)}${run.map((p) => `L${round(p.x)} ${round(p.y)}`).join("")}L${round(run[run.length - 1].x)} ${round(base)}Z`)
    .join("");

/** The paths of a sparkline: scaled to its own range, with a margin so the 2px line is not clipped at its top and bottom. */
export function sparkPaths(values) {
  const known = values.filter(isNumber);
  if (known.length < 2) return { line: "", area: "" };
  const min = Math.min(...known);
  const max = Math.max(...known);
  const margin = 8;
  const y = (v) => (max === min ? 50 : margin + (100 - margin * 2) * (1 - (v - min) / (max - min)));
  const points = values.map((v, i) => (isNumber(v) ? { x: xAt(i, values.length), y: y(v) } : null));
  return { line: linePath(points), area: areaPath(points) };
}

/** The change across a run of values, first known value to last: `change` is a fraction, `direction` is up, down or flat. */
export function trendOf(values, flatBelow = 0.0005) {
  const known = values.filter(isNumber);
  const first = known[0];
  const last = known[known.length - 1];
  if (known.length < 2 || !first) return { change: 0, direction: "flat" };
  const change = (last - first) / Math.abs(first);
  return { change, direction: Math.abs(change) < flatBelow ? "flat" : change > 0 ? "up" : "down" };
}

/** Indexes for time-axis labels, evenly spread from the first to the last: `count` of them, or all when there are fewer. */
export function xTickIndexes(n, count = 4) {
  if (n <= count) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: count }, (_, i) => Math.round((i / (count - 1)) * (n - 1)));
}

/** The nearest data index for a position along the axis, as a fraction from the start edge. */
export const nearestIndex = (fraction, n) => Math.max(0, Math.min(n - 1, Math.round(fraction * (n - 1))));

/** The last known point of a series, or null: where its end dot and end label go. */
export function lastPoint(points) {
  for (let i = points.length - 1; i >= 0; i--) if (points[i]) return { ...points[i], index: i };
  return null;
}

/** True when two end labels would overlap on a plot `height` pixels tall (each label `lineHeight` pixels tall). */
export function labelsCollide(ys, height, lineHeight = 16) {
  const sorted = [...ys].sort((a, b) => a - b);
  return sorted.some((y, i) => i > 0 && ((y - sorted[i - 1]) / 100) * height < lineHeight);
}
