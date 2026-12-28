export function lineMarks(s, values, inputs) {
  const nums = values.filter((v) => typeof v === "number");
  const ticks = Array.isArray(inputs.ticks) ? inputs.ticks.map((t) => Number(String(t).replace(/[^\d.-]/g, ""))) : [];
  const range = ticks.length > 1 && ticks.every(Number.isFinite) ? ticks : nums;
  const [min, max] = [Math.min(...range), Math.max(...range)];
  const span = max - min || 1;
  const x = (i) => (values.length > 1 ? (i / (values.length - 1)) * 100 : 50);
  const y = range === ticks ? (v) => (1 - (v - min) / span) * 100 : (v) => 8 + (1 - (v - min) / span) * 84;
  const runs = [];
  values.forEach((v, i) => {
    if (typeof v !== "number") return runs.push(null);
    if (!runs.length || runs.at(-1) === null) runs.push([]);
    runs.at(-1).push([x(i), y(v)]);
  });
  const stepped = (r) => r.flatMap((p, i) => (i && s.curve === "step" ? [[p[0], r[i - 1][1]], p] : [p]));
  const paths = runs.filter(Boolean).map(stepped);
  const pts = (r) => r.map(([px, py]) => `${px} ${py}`).join("L");
  const wash = s.wash ? paths.map((r) => `<path d="M${r[0][0]} 100L${pts(r)}L${r.at(-1)[0]} 100z" fill="currentColor" fill-opacity="${s.wash}" stroke="none"/>`).join("") : "";
  const width = typeof s["stroke-width"] === "number" ? s["stroke-width"] : 2;
  const strokes = paths.map((r) => `<path d="M${pts(r)}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="${s.join ?? "round"}" stroke-linecap="${s.cap ?? "round"}"${s.dash === "dashed" ? ' stroke-dasharray="4 3"' : ""} vector-effect="non-scaling-stroke"/>`).join("");
  return `${wash}${strokes}`;
}
