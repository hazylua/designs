// The engine's result as plain tables. The only colors on the page are the generated ones, shown as swatches.
import { useMemo, useState } from "react";
import { argbFromHex, contrastRatio, MODES, type CheckResult, type ConfigOverrides, type PaletteResult, type TraceStep } from "../palettes/index.ts";
import type { MessageId, Translate } from "./messages.ts";

// Text on a swatch: black or white, whichever contrasts more with it.
const ink = (hex: string): string => {
  const argb = argbFromHex(hex);
  return contrastRatio(argb, 0xff000000) >= contrastRatio(argb, 0xffffffff) ? "#000000" : "#ffffff";
};

function Swatch({ hex, label = hex }: { hex: string; label?: string }) {
  return <td style={{ background: hex, color: ink(hex) }}>{label}</td>;
}

function traceText(step: TraceStep, t: Translate): string {
  switch (step.step) {
    case "source":
      return t("trace.source", step);
    case "chroma":
      return t("trace.chroma", step);
    case "derive":
      return t("trace.derive", { ...step, capped: step.capped ? t("trace.derive.capped") : "" });
    case "harmonize":
      return "skipped" in step ? t("trace.harmonize.skipped", step) : t("trace.harmonize", step);
    case "hue-band":
      return t("trace.hueBand", { ...step, min: step.band[0], max: step.band[1] });
  }
}

function CheckRow({ r, t, locale, hidden }: { r: CheckResult; t: Translate; locale: string; hidden: boolean }) {
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  let measured: string;
  let required: string;
  if (r.check === "semantic") {
    measured = t("measure.semantic", r.measured);
    required = t("required.semantic", { ...r.required, min: r.required.band[0], max: r.required.band[1] });
  } else if (r.check === "contrast") {
    measured = t("measure.ratio", { value: r.measured });
    required = t("measure.ratio", { value: r.required });
  } else {
    measured = fmt.format(r.measured);
    required = `≥ ${fmt.format(r.required)}`;
  }
  return (
    <tr data-ok={String(r.ok)} hidden={hidden}>
      <td>{t(`check.${r.check}`, { vision: r.check === "distinct" ? t(`vision.${r.vision}`) : "" })}</td>
      <td>{t(`mode.${r.mode}`)}</td>
      <td>{r.roles.join(" / ")}</td>
      <td>{measured}</td>
      <td>{required}</td>
      <td>{t(`level.${r.level}`)}</td>
      <td>{r.ok ? t("checks.ok") : <strong>{t("checks.fail")}</strong>}</td>
    </tr>
  );
}

function Output({ result, overrides, t }: { result: PaletteResult; overrides: ConfigOverrides; t: Translate }) {
  const json = useMemo(() => JSON.stringify(result, null, 2), [result]);
  const [copyLabel, setCopyLabel] = useState<MessageId>("output.copy");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopyLabel("output.copied");
      setTimeout(() => setCopyLabel("output.copy"), 2000);
    } catch {
      setCopyLabel("output.copyFailed");
    }
  };
  return (
    <>
      <h3>{t("output.title")}</h3>
      <p>
        {"clipboard" in navigator ? (
          <button type="button" onClick={() => void copy()}>
            {t(copyLabel)}
          </button>
        ) : null}{" "}
        <a href={`data:application/json;charset=utf-8,${encodeURIComponent(json)}`} download="palettes.json">
          {t("output.download")}
        </a>
      </p>
      <details>
        <summary>palettes.json</summary>
        <pre>{json}</pre>
      </details>
      <details>
        <summary>{t("output.config")}</summary>
        <pre>{JSON.stringify(overrides, null, 2)}</pre>
      </details>
    </>
  );
}

export function ResultView({ result, overrides, t, locale }: { result: PaletteResult; overrides: ConfigOverrides; t: Translate; locale: string }) {
  const [onlyFailures, setOnlyFailures] = useState(false);
  const v = result.validation;
  const tones = result.input.tones;
  const roleNames = Object.keys(result.roles.light);
  const headers: MessageId[] = ["checks.check", "checks.mode", "checks.subject", "checks.measured", "checks.required", "checks.level", "checks.result"];
  return (
    <>
      <p>
        <output>
          {v.passed ? t("result.passed") : t("result.failed", { count: v.counts.error })} {t("result.warnings", { count: v.counts.warning })}
        </output>
      </p>

      <h3>{t("palettes.title")}</h3>
      <table border={1}>
        <thead>
          <tr>
            <th>{t("palettes.name")}</th>
            <th>{t("palettes.hue")}</th>
            <th>{t("palettes.chroma")}</th>
            <th>{t("palettes.key")}</th>
            {tones.map((tone) => (
              <th key={tone}>{tone}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(result.palettes).map(([name, p]) => (
            <tr key={name}>
              <th>{name}</th>
              <td>{p.hue}</td>
              <td>{p.chroma}</td>
              <Swatch hex={p.keyColor} />
              {tones.map((tone) => {
                const hex = p.tones[String(tone)];
                return hex ? <Swatch key={tone} hex={hex} /> : <td key={tone}>–</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <h3>{t("trace.title")}</h3>
      <dl>
        {Object.entries(result.palettes).flatMap(([name, p]) => [
          <dt key={name}>{name}</dt>,
          ...p.trace.map((s, i) => <dd key={`${name}-${i}`}>{traceText(s, t)}</dd>),
        ])}
      </dl>

      <h3>{t("roles.title")}</h3>
      <table border={1}>
        <thead>
          <tr>
            <th rowSpan={2}>{t("roles.role")}</th>
            {MODES.map((m) => (
              <th key={m} colSpan={3}>
                {t(`mode.${m}`)}
              </th>
            ))}
          </tr>
          <tr>
            {MODES.map((m) => [
              <th key={`${m}-p`}>{t("roles.palette")}</th>,
              <th key={`${m}-t`}>{t("roles.tone")}</th>,
              <th key={`${m}-c`}>{t("roles.color")}</th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {roleNames.map((role) => (
            <tr key={role}>
              <th>{role}</th>
              {MODES.map((m) => {
                const r = result.roles[m][role];
                return r ? [<td key={`${m}-p`}>{r.palette}</td>, <td key={`${m}-t`}>{r.tone}</td>, <Swatch key={`${m}-c`} hex={r.hex} />] : null;
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <h3>{t("checks.title")}</h3>
      <p>
        <label>
          <input type="checkbox" checked={onlyFailures} onChange={(e) => setOnlyFailures(e.target.checked)} /> {t("checks.onlyFailures")}
        </label>
      </p>
      <table border={1}>
        <thead>
          <tr>
            {headers.map((k) => (
              <th key={k}>{t(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {v.results.map((r, i) => (
            <CheckRow key={i} r={r} t={t} locale={locale} hidden={onlyFailures && r.ok} />
          ))}
        </tbody>
      </table>

      <Output result={result} overrides={overrides} t={t} />
    </>
  );
}
