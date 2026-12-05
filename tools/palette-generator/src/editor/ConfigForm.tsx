// The input form: one fieldset per palette, harmonization, tones, and roles and checks as JSON.
import { useId, type ChangeEvent, type Dispatch, type ReactNode } from "react";
import type { EditorAction, EditorState, PaletteDraft } from "./state.ts";
import type { Translate } from "./messages.ts";

const HEX6 = /^#[0-9a-f]{6}$/i;

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <p>
      <label htmlFor={id}>{label}</label> {children(id)}
    </p>
  );
}

type PaletteProps = { name: string; draft: PaletteDraft; names: string[]; t: Translate; dispatch: Dispatch<EditorAction> };

function PaletteFieldset({ name, draft, names, t, dispatch }: PaletteProps) {
  const set = (field: keyof PaletteDraft) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    dispatch({
      type: "setPalette",
      name,
      field,
      value: e.target instanceof HTMLInputElement && e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });
  return (
    <fieldset data-palette={name}>
      <legend>{name}</legend>
      <Field label={t("form.kind")}>
        {(id) => (
          <select id={id} value={draft.kind} onChange={set("kind")}>
            <option value="source">{t("form.kind.source")}</option>
            <option value="from">{t("form.kind.from")}</option>
          </select>
        )}
      </Field>
      {draft.kind === "source" ? (
        <Field label={t("form.source")}>
          {(id) => (
            <>
              <input id={id} type="text" size={8} value={draft.source} pattern="#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?" onChange={set("source")} />{" "}
              <input
                type="color"
                aria-label={t("form.source")}
                value={HEX6.test(draft.source) ? draft.source.toLowerCase() : "#808080"}
                onChange={set("source")}
              />
            </>
          )}
        </Field>
      ) : (
        <div>
          <Field label={t("form.from")}>
            {(id) => (
              <select id={id} value={draft.from} onChange={set("from")}>
                {names
                  .filter((n) => n !== name)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </select>
            )}
          </Field>
          <Field label={t("form.hueShift")}>{(id) => <input id={id} type="number" step="any" value={draft.hueShift} onChange={set("hueShift")} />}</Field>
          <Field label={t("form.chromaFactor")}>
            {(id) => <input id={id} type="number" step="any" min={0} value={draft.chromaFactor} onChange={set("chromaFactor")} />}
          </Field>
        </div>
      )}
      <Field label={t("form.chroma")}>{(id) => <input id={id} type="number" step="any" min={0} value={draft.chroma} onChange={set("chroma")} />}</Field>
      <Field label={t("form.harmonize")}>{(id) => <input id={id} type="checkbox" checked={draft.harmonize} onChange={set("harmonize")} />}</Field>
      <p>
        {t("form.hueBand")}{" "}
        <input
          type="number"
          step="any"
          min={0}
          max={360}
          aria-label={`${t("form.hueBand")} ${t("form.hueBand.min")}`}
          value={draft.bandMin}
          onChange={set("bandMin")}
        />{" "}
        –{" "}
        <input
          type="number"
          step="any"
          min={0}
          max={360}
          aria-label={`${t("form.hueBand")} ${t("form.hueBand.max")}`}
          value={draft.bandMax}
          onChange={set("bandMax")}
        />
      </p>
    </fieldset>
  );
}

export function ConfigForm({ state, t, dispatch }: { state: EditorState; t: Translate; dispatch: Dispatch<EditorAction> }) {
  const names = Object.keys(state.palettes);
  const setHarmonize = (field: keyof EditorState["harmonize"]) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    dispatch({ type: "setHarmonize", field, value: e.target.value });
  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <h2>{t("form.title")}</h2>
      <h3>{t("form.palettes")}</h3>
      {names.map((n) => {
        const draft = state.palettes[n];
        return draft ? <PaletteFieldset key={n} name={n} draft={draft} names={names} t={t} dispatch={dispatch} /> : null;
      })}
      <fieldset>
        <legend>{t("form.harmonizeSettings")}</legend>
        <Field label={t("form.harmonize.toward")}>
          {(id) => (
            <select id={id} value={state.harmonize.toward} onChange={setHarmonize("toward")}>
              {names.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label={t("form.harmonize.amount")}>
          {(id) => <input id={id} type="number" step="any" min={0} max={1} value={state.harmonize.amount} onChange={setHarmonize("amount")} />}
        </Field>
        <Field label={t("form.harmonize.maxRotation")}>
          {(id) => <input id={id} type="number" step="any" min={0} max={180} value={state.harmonize.maxRotation} onChange={setHarmonize("maxRotation")} />}
        </Field>
        <Field label={t("form.harmonize.minChroma")}>
          {(id) => <input id={id} type="number" step="any" min={0} value={state.harmonize.minChroma} onChange={setHarmonize("minChroma")} />}
        </Field>
      </fieldset>
      <Field label={t("form.tones")}>
        {(id) => <input id={id} type="text" size={80} value={state.tones} onChange={(e) => dispatch({ type: "setTones", value: e.target.value })} />}
      </Field>
      <details>
        <summary>{t("form.advanced")}</summary>
        <textarea
          rows={16}
          cols={80}
          spellCheck={false}
          aria-label={t("form.advanced")}
          value={state.advancedText}
          onChange={(e) => dispatch({ type: "setAdvanced", value: e.target.value })}
        />
        <p role="alert">{state.advancedError}</p>
      </details>
      <p>
        <button type="button" onClick={() => dispatch({ type: "reset" })}>
          {t("form.reset")}
        </button>
      </p>
    </form>
  );
}
