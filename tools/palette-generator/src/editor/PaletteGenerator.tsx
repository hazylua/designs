// The page's island: the form, the result, and the address that carries the config's changes so a link can be shared.
import { useEffect, useMemo, useReducer } from "react";
import { generate } from "../palettes/index.ts";
import { createTranslator } from "./messages.ts";
import { ConfigForm } from "./ConfigForm.tsx";
import { ResultView } from "./ResultView.tsx";
import { configFromHash, configFromState, editorReducer, hashFromConfig, overridesFromConfig, stateFromConfig } from "./state.ts";

export function PaletteGenerator({ locale = "en" }: { locale?: string }) {
  const t = useMemo(() => createTranslator(locale), [locale]);
  const [state, dispatch] = useReducer(editorReducer, undefined, () => stateFromConfig(configFromHash(location.hash)));
  const config = useMemo(() => configFromState(state), [state]);
  const result = useMemo(() => generate(config), [config]);

  useEffect(() => {
    history.replaceState(null, "", hashFromConfig(config) || location.pathname + location.search);
  }, [config]);

  return (
    <>
      <ConfigForm state={state} t={t} dispatch={dispatch} />
      <section aria-live="polite">
        <h2>{t("result.title")}</h2>
        {result.ok ? (
          <ResultView result={result.value} overrides={overridesFromConfig(config)} t={t} locale={locale} />
        ) : (
          <p role="alert">{t("result.configError", { code: result.error.code, detail: JSON.stringify(result.error.detail) })}</p>
        )}
      </section>
    </>
  );
}
