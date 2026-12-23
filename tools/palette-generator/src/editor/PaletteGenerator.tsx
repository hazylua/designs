import { useEffect, useMemo, useReducer } from "react";
import { generate } from "../palettes/index.ts";
import { createTranslator } from "./messages.ts";
import { causeText } from "./cause.ts";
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
          <p role="alert">{t("result.configError", { cause: causeText(result.error, t, locale) })}</p>
        )}
      </section>
    </>
  );
}
