import { useCallback, useRef, type Dispatch } from "react";
import { useTranslation } from "react-i18next";
import { labelOf, type Candidate, type Side } from "../candidates/ui.ts";
import { isTweaked, kindOf, matches, shown, valueOfDraft, type PanelAction, type PanelState } from "./panel.ts";
import type { ScrollLock } from "./scroll-lock.ts";
import type { PanelEntry } from "./types.ts";

const WAIT_MS = 250; // typing pauses this long before a value is tried

type Props = {
  candidate: Candidate;
  side: Side;
  values: PanelEntry[];
  state: PanelState;
  dispatch: Dispatch<PanelAction>;
  onTry: (tweak: { path: string; to: string | number | boolean | null }) => void;
  lock: ScrollLock;
};

/** Every value a candidate sets that differs from what the session keeps, each editable as a tweak. */
export function ValuesPanel({ candidate, side, values, state, dispatch, onTry, lock }: Props) {
  const { t } = useTranslation();
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const { register } = lock;
  const scroller = useCallback(
    (el: HTMLDivElement | null) => {
      register("values", side, el);
      return () => register("values", side, null);
    },
    [register, side],
  );

  if (!values.length) return <p className="note">{t("sessions.panel.none")}</p>;

  const later = (path: string, work: () => void) => {
    clearTimeout(timers.current.get(path));
    timers.current.set(path, setTimeout(work, WAIT_MS));
  };
  return (
    <details className="values" open>
      <summary>{t("sessions.panel.heading")}</summary>
      <input
        type="search"
        placeholder={t("sessions.panel.filter")}
        aria-label={t("sessions.panel.filter")}
        value={state.filter}
        onChange={(e) => dispatch({ type: "filter", text: e.target.value })}
      />
      <div className="scroll" ref={scroller}>
        <table>
          <tbody>
            {values.map((v) => {
              const name = labelOf(candidate, v.path);
              const kind = kindOf(v);
              const draft = state.drafts[v.path] ?? (kind === "boolean" ? v.value === true : String(v.value ?? ""));
              const changed = isTweaked(v);
              const edit = (next: string | boolean) => {
                dispatch({ type: "type", path: v.path, draft: next });
                const to = valueOfDraft(kind, next);
                if (to !== null) later(v.path, () => onTry({ path: v.path, to }));
              };
              const putBack = () => {
                dispatch({ type: "putBack", path: v.path });
                clearTimeout(timers.current.get(v.path));
                onTry({ path: v.path, to: v.original as string | number | boolean | null });
              };
              return (
                <tr key={v.path} hidden={!matches(name, state.filter)} data-tweaked={changed ? "" : undefined}>
                  <th scope="row" className="code">
                    {name}
                  </th>
                  <td>
                    {kind === "boolean" ? (
                      <input type="checkbox" aria-label={name} checked={draft === true} onChange={(e) => edit(e.target.checked)} />
                    ) : (
                      <input
                        type={kind === "number" ? "number" : "text"}
                        step={kind === "number" ? "any" : undefined}
                        aria-label={name}
                        value={String(draft)}
                        spellCheck={false}
                        autoComplete="off"
                        onChange={(e) => edit(e.target.value)}
                      />
                    )}{" "}
                    {changed ? (
                      <>
                        <span className="note">{t("sessions.panel.was", { value: shown(v.original) })}</span>{" "}
                        <button type="button" data-small="" aria-label={t("sessions.panel.resetLabel", { path: name })} onClick={putBack}>
                          {t("sessions.panel.reset")}
                        </button>
                      </>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </details>
  );
}
