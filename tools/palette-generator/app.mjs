// The page: a form over the engine's config, and the engine's result drawn as plain tables. Unstyled for now: the only
// colors on the page are the generated ones, shown as swatches. All logic lives in engine/; this file only reads the
// form and draws.
import { contrastRatio, DEFAULT_CONFIG, generate, GENERATOR_VERSION, MCU_VERSION, MODES, PaletteConfigError, resolveConfig } from "./engine/index.mjs";
import { createTranslator } from "./messages.mjs";

const LOCALE = "en";
const t = createTranslator(LOCALE);
const clone = (v) => JSON.parse(JSON.stringify(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Element builder: h("p", { id: "x" }, "text", child). Attributes starting with "on" are listeners. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "style") el.style.cssText = v;
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

let uid = 0;
const field = (label, input) => {
  input.id ||= `f${++uid}`;
  return h("p", {}, h("label", { for: input.id }, label), " ", input);
};

// ---- state: the caller's config, which the engine merges over its defaults. Only the differences go in the address.

function diffFromDefaults(config) {
  const out = {};
  const entries = (key) => {
    const changed = {};
    for (const [k, v] of Object.entries(config[key])) if (!same(v, DEFAULT_CONFIG[key][k])) changed[k] = v;
    for (const k of Object.keys(DEFAULT_CONFIG[key])) if (!(k in config[key])) changed[k] = null;
    if (Object.keys(changed).length) out[key] = changed;
  };
  entries("palettes");
  entries("roles");
  entries("checks");
  const harmonize = Object.fromEntries(Object.entries(config.harmonize).filter(([k, v]) => !same(v, DEFAULT_CONFIG.harmonize[k])));
  if (Object.keys(harmonize).length) out.harmonize = harmonize;
  if (!same(config.tones, DEFAULT_CONFIG.tones)) out.tones = config.tones;
  return out;
}

// The config the address carries, merged over the defaults the way the engine merges it. A broken address gives the
// defaults rather than a broken page.
function configFromAddress() {
  try {
    return clone(resolveConfig(location.hash.length > 1 ? JSON.parse(decodeURIComponent(location.hash.slice(1))) : {}));
  } catch {
    return clone(DEFAULT_CONFIG);
  }
}

// ---- the form

const numberOrNull = (input) => (input.value.trim() === "" ? undefined : Number(input.value));

function paletteFieldset(name, entry, names) {
  const kind = h("select", {}, h("option", { value: "source" }, t("form.kind.source")), h("option", { value: "from" }, t("form.kind.from")));
  kind.value = entry.from != null ? "from" : "source";
  const sourceText = h("input", { type: "text", value: entry.source ?? "#808080", size: 8, pattern: "#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?" });
  const sourcePicker = h("input", { type: "color", value: /^#[0-9a-f]{6}$/i.test(entry.source ?? "") ? entry.source : "#808080", "aria-label": t("form.source") });
  sourcePicker.addEventListener("input", () => {
    sourceText.value = sourcePicker.value;
  });
  sourceText.addEventListener("input", () => {
    if (/^#[0-9a-f]{6}$/i.test(sourceText.value)) sourcePicker.value = sourceText.value.toLowerCase();
  });
  const from = h("select", {}, names.filter((n) => n !== name).map((n) => h("option", { value: n }, n)));
  from.value = entry.from ?? names[0];
  const hueShift = h("input", { type: "number", step: "any", value: entry.hueShift ?? 0 });
  const chroma = h("input", { type: "number", step: "any", min: 0, value: entry.chroma ?? "" });
  const chromaFactor = h("input", { type: "number", step: "any", min: 0, value: entry.chromaFactor ?? "" });
  const harmonize = h("input", { type: "checkbox", checked: !!entry.harmonize });
  const bandMin = h("input", { type: "number", step: "any", min: 0, max: 360, value: entry.hueBand?.[0] ?? "", "aria-label": `${t("form.hueBand")} ${t("form.hueBand.min")}` });
  const bandMax = h("input", { type: "number", step: "any", min: 0, max: 360, value: entry.hueBand?.[1] ?? "", "aria-label": `${t("form.hueBand")} ${t("form.hueBand.max")}` });

  const sourceRow = h("p", {}, h("label", { for: (sourceText.id = `f${++uid}`) }, t("form.source")), " ", sourceText, " ", sourcePicker);
  const fromRows = h("div", {}, field(t("form.from"), from), field(t("form.hueShift"), hueShift), field(t("form.chromaFactor"), chromaFactor));
  const showKind = () => {
    sourceRow.hidden = kind.value !== "source";
    fromRows.hidden = kind.value !== "from";
  };
  kind.addEventListener("change", showKind);
  showKind();

  const fs = h(
    "fieldset",
    {},
    h("legend", {}, name),
    field(t("form.kind"), kind),
    sourceRow,
    fromRows,
    field(t("form.chroma"), chroma),
    field(t("form.harmonize"), harmonize),
    h("p", {}, t("form.hueBand"), " ", bandMin, " – ", bandMax),
  );
  fs.read = () => {
    const out = {};
    if (kind.value === "source") out.source = sourceText.value.trim();
    else {
      out.from = from.value;
      out.hueShift = numberOrNull(hueShift) ?? 0;
      const f = numberOrNull(chromaFactor);
      if (f !== undefined) out.chromaFactor = f;
    }
    const c = numberOrNull(chroma);
    if (c !== undefined) out.chroma = c;
    if (harmonize.checked) out.harmonize = true;
    const lo = numberOrNull(bandMin);
    const hi = numberOrNull(bandMax);
    if (lo !== undefined || hi !== undefined) out.hueBand = [lo, hi];
    // Keep the defaults' key order so an unchanged palette compares equal and stays out of the address.
    const order = ["source", "from", "hueShift", "chroma", "chromaFactor", "harmonize", "hueBand"];
    return Object.fromEntries(order.filter((k) => k in out).map((k) => [k, out[k]]));
  };
  return fs;
}

function buildForm(config, onChange) {
  const names = Object.keys(config.palettes);
  const paletteSets = names.map((n) => paletteFieldset(n, config.palettes[n], names));

  const toward = h("select", {}, names.map((n) => h("option", { value: n }, n)));
  toward.value = config.harmonize.toward;
  const amount = h("input", { type: "number", step: "any", min: 0, max: 1, value: config.harmonize.amount });
  const maxRotation = h("input", { type: "number", step: "any", min: 0, max: 180, value: config.harmonize.maxRotation });
  const minChroma = h("input", { type: "number", step: "any", min: 0, value: config.harmonize.minChroma });
  const tones = h("input", { type: "text", size: 80, value: config.tones.join(", ") });
  const advanced = h("textarea", { rows: 16, cols: 80, spellcheck: "false" }, JSON.stringify({ roles: config.roles, checks: config.checks }, null, 2));
  const advancedError = h("p", { role: "alert" });

  const form = h(
    "form",
    { onsubmit: (e) => e.preventDefault() },
    h("h2", {}, t("form.title")),
    h("h3", {}, t("form.palettes")),
    paletteSets,
    h(
      "fieldset",
      {},
      h("legend", {}, t("form.harmonizeSettings")),
      field(t("form.harmonize.toward"), toward),
      field(t("form.harmonize.amount"), amount),
      field(t("form.harmonize.maxRotation"), maxRotation),
      field(t("form.harmonize.minChroma"), minChroma),
    ),
    field(t("form.tones"), tones),
    h("details", {}, h("summary", {}, t("form.advanced")), advanced, advancedError),
    h("p", {}, h("button", { type: "button", onclick: () => onChange(null) }, t("form.reset"))),
  );

  let lastAdvanced = { roles: config.roles, checks: config.checks };
  const read = () => {
    try {
      lastAdvanced = JSON.parse(advanced.value);
      advancedError.textContent = "";
    } catch (e) {
      advancedError.textContent = e.message;
    }
    return {
      palettes: Object.fromEntries(names.map((n, i) => [n, paletteSets[i].read()])),
      harmonize: { toward: toward.value, amount: Number(amount.value), maxRotation: Number(maxRotation.value), minChroma: Number(minChroma.value) },
      tones: tones.value
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number),
      roles: lastAdvanced.roles ?? {},
      checks: lastAdvanced.checks ?? {},
    };
  };
  form.addEventListener("input", () => onChange(read()));
  form.addEventListener("change", () => onChange(read()));
  return form;
}

// ---- the result

const ink = (hex) => {
  const argb = (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0;
  return contrastRatio(argb, 0xff000000) >= contrastRatio(argb, 0xffffffff) ? "#000000" : "#ffffff";
};
const swatch = (hex, label = hex) => h("td", { style: `background:${hex};color:${ink(hex)}` }, label);

function traceText(step) {
  switch (step.step) {
    case "source":
      return t("trace.source", step);
    case "chroma":
      return t("trace.chroma", step);
    case "derive":
      return t("trace.derive", { ...step, capped: step.capped ? t("trace.derive.capped") : "" });
    case "harmonize":
      return step.skipped ? t("trace.harmonize.skipped", step) : t("trace.harmonize", step);
    case "hue-band":
      return t("trace.hueBand", { ...step, min: step.band[0], max: step.band[1] });
    default:
      return JSON.stringify(step);
  }
}

function checkRow(r) {
  const fmt = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
  let measured;
  let required;
  if (r.check === "contrast") {
    measured = t("measure.ratio", { value: r.measured });
    required = t("measure.ratio", { value: r.required });
  } else if (r.check === "semantic") {
    measured = t("measure.semantic", r.measured);
    required = t("required.semantic", { ...r.required, min: r.required.band[0], max: r.required.band[1] });
  } else {
    measured = fmt.format(r.measured);
    required = `≥ ${fmt.format(r.required)}`;
  }
  return h(
    "tr",
    { "data-ok": String(r.ok) },
    h("td", {}, t(`check.${r.check}`, { vision: r.vision ? t(`vision.${r.vision}`) : "" })),
    h("td", {}, t(`mode.${r.mode}`)),
    h("td", {}, r.roles.join(" / ")),
    h("td", {}, measured),
    h("td", {}, required),
    h("td", {}, t(`level.${r.level}`)),
    h("td", {}, r.ok ? t("checks.ok") : h("strong", {}, t("checks.fail"))),
  );
}

function renderResult(target, config) {
  target.replaceChildren();
  let result;
  try {
    result = generate(config);
  } catch (e) {
    if (!(e instanceof PaletteConfigError)) throw e;
    target.append(h("h2", {}, t("result.title")), h("p", { role: "alert" }, t("result.configError", { code: e.code, detail: JSON.stringify(e.detail) })));
    return;
  }
  const v = result.validation;
  target.append(
    h("h2", {}, t("result.title")),
    h("p", { role: "status" }, v.passed ? t("result.passed") : t("result.failed", { count: v.counts.error }), " ", t("result.warnings", { count: v.counts.warning })),
  );

  const tones = result.input.tones;
  target.append(
    h("h3", {}, t("palettes.title")),
    h(
      "table",
      { border: 1 },
      h("thead", {}, h("tr", {}, h("th", {}, t("palettes.name")), h("th", {}, t("palettes.hue")), h("th", {}, t("palettes.chroma")), h("th", {}, t("palettes.key")), tones.map((tone) => h("th", {}, tone)))),
      h(
        "tbody",
        {},
        Object.entries(result.palettes).map(([name, p]) =>
          h("tr", {}, h("th", {}, name), h("td", {}, p.hue), h("td", {}, p.chroma), swatch(p.keyColor), tones.map((tone) => swatch(p.tones[tone]))),
        ),
      ),
    ),
    h("h3", {}, t("trace.title")),
    h("dl", {}, Object.entries(result.palettes).flatMap(([name, p]) => [h("dt", {}, name), p.trace.map((s) => h("dd", {}, traceText(s)))])),
  );

  const roleNames = Object.keys(result.roles.light);
  target.append(
    h("h3", {}, t("roles.title")),
    h(
      "table",
      { border: 1 },
      h(
        "thead",
        {},
        h("tr", {}, h("th", { rowspan: 2 }, t("roles.role")), MODES.map((m) => h("th", { colspan: 3 }, t(`mode.${m}`)))),
        h("tr", {}, MODES.map(() => [h("th", {}, t("roles.palette")), h("th", {}, t("roles.tone")), h("th", {}, t("roles.color"))])),
      ),
      h(
        "tbody",
        {},
        roleNames.map((role) =>
          h("tr", {}, h("th", {}, role), MODES.map((m) => {
            const r = result.roles[m][role];
            return [h("td", {}, r.palette), h("td", {}, r.tone), swatch(r.hex)];
          })),
        ),
      ),
    ),
  );

  const onlyFailures = h("input", { type: "checkbox", id: "only-failures" });
  const body = h("tbody", {}, v.results.map(checkRow));
  onlyFailures.addEventListener("change", () => {
    for (const row of body.rows) row.hidden = onlyFailures.checked && row.dataset.ok === "true";
  });
  target.append(
    h("h3", {}, t("checks.title")),
    h("p", {}, onlyFailures, " ", h("label", { for: "only-failures" }, t("checks.onlyFailures"))),
    h(
      "table",
      { border: 1 },
      h("thead", {}, h("tr", {}, ["check", "mode", "subject", "measured", "required", "level", "result"].map((k) => h("th", {}, t(`checks.${k}`))))),
      body,
    ),
  );

  const json = JSON.stringify(result, null, 2);
  const copy = h("button", { type: "button" }, t("output.copy"));
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(json);
      copy.textContent = t("output.copied");
      setTimeout(() => (copy.textContent = t("output.copy")), 2000);
    } catch {
      copy.textContent = t("output.copyFailed");
    }
  });
  const download = h("a", { href: URL.createObjectURL(new Blob([json], { type: "application/json" })), download: "palettes.json" }, t("output.download"));
  target.append(
    h("h3", {}, t("output.title")),
    h("p", {}, navigator.clipboard ? copy : null, " ", download),
    h("details", {}, h("summary", {}, "palettes.json"), h("pre", {}, json)),
    h("details", {}, h("summary", {}, t("output.config")), h("pre", {}, JSON.stringify(diffFromDefaults(config), null, 2))),
  );
}

// ---- wiring

function start() {
  const app = document.getElementById("app");
  document.title = t("page.title");
  const formSlot = h("div");
  const resultSlot = h("section", { "aria-live": "polite" });
  app.replaceChildren(
    h("h1", {}, t("page.title")),
    h("p", {}, t("page.intro")),
    h("p", {}, t("page.engine", { version: GENERATOR_VERSION, mcu: MCU_VERSION })),
    formSlot,
    resultSlot,
  );

  let config = configFromAddress();
  const update = (next) => {
    if (next === null) {
      config = clone(DEFAULT_CONFIG);
      formSlot.replaceChildren(buildForm(config, update));
    } else config = next;
    const diff = diffFromDefaults(config);
    history.replaceState(null, "", Object.keys(diff).length ? `#${encodeURIComponent(JSON.stringify(diff))}` : location.pathname + location.search);
    renderResult(resultSlot, config);
  };
  formSlot.append(buildForm(config, update));
  renderResult(resultSlot, config);
}

start();
