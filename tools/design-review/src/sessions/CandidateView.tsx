import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useReducer, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { Side } from "../candidates/ui.ts";
import { draw, drawingQuery } from "./queries.ts";
import type { ScrollLock } from "./scroll-lock.ts";
import { Status } from "../shared/Status.tsx";
import type { Round } from "./types.ts";
import { ValuesPanel } from "./ValuesPanel.tsx";
import { emptyPanel, panelReducer } from "./panel.ts";

type Tweak = { path: string; to: string | number | boolean | null };

/** One candidate: its check, its drawing and its values. Every edit asks the server to try it and draw it again. */
export function CandidateView({ id, round, index, side, lock }: { id: string; round: Round; index: number; side: Side; lock: ScrollLock }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const candidate = round.candidates[side];
  const query = drawingQuery(id, index, side);
  const { data: drawing, ...first } = useQuery(query);
  const [panel, dispatch] = useReducer(panelReducer, emptyPanel);
  const latest = useRef(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const tried = useMutation({
    mutationFn: async ({ tweak, seq }: { tweak: Tweak; seq: number }) => ({ seq, drawing: await draw.orThrow({ id, round: index, side, tweak }) }),
    onSuccess: ({ seq, drawing: next }) => {
      if (seq === latest.current) client.setQueryData(query.queryKey, next); // else a later edit's drawing is on its way
    },
  });
  const tryWith = (tweak: Tweak) => tried.mutate({ seq: ++latest.current, tweak });
  const { register } = lock;

  const failed = drawing?.check.problems.length ?? 0;
  const label = side.toUpperCase();
  return (
    <article
      className="panel candidate"
      aria-labelledby={`candidate-${side}`}
      data-side={side}
      data-check={drawing ? (failed ? "failed" : "passed") : "checking"}
    >
      <header className="panel-head">
        <h3 id={`candidate-${side}`}>{t("sessions.candidate.label", { side: label })}</h3>
        <div className="row">
          <span className="chip" data-tone={drawing ? (failed ? "bad" : "good") : undefined}>
            {!drawing ? t("sessions.candidate.checking") : failed ? t("sessions.candidate.failed", { count: failed }) : t("sessions.candidate.passed")}
          </span>
        </div>
      </header>
      <div className="panel-body">
        <p className="note small">{t("sessions.candidate.by", { by: candidate.by })}</p>
        {candidate.note ? <p>{candidate.note}</p> : null}
        {failed ? (
          <ul className="problems">
            {drawing?.check.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}
        {drawing?.check.release.length ? (
          <div data-tone="warn">
            <p>{t("sessions.candidate.release")}</p>
            <ul>
              {drawing.check.release.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {drawing && !failed && !drawing.html ? <p className="note">{t("sessions.candidate.nothing")}</p> : null}
        <Status query={{ isPending: first.isPending, error: first.error }} />
      </div>
      {drawing?.html && !failed ? (
        <iframe
          ref={frame}
          className="frame"
          // Same origin, so the scroll lock can follow the drawing; no scripts, which a drawing never needs.
          sandbox="allow-same-origin"
          title={t("sessions.candidate.frame", { side: label })}
          srcDoc={drawing.html}
          onLoad={() => {
            register("drawing", side, frame.current?.contentWindow ?? null);
            const doc = frame.current?.contentDocument;
            if (frame.current && doc) frame.current.style.blockSize = `${doc.documentElement.scrollHeight}px`;
          }}
        />
      ) : null}
      {drawing ? (
        <div className="panel-body">
          <ValuesPanel candidate={candidate} side={side} values={drawing.values} state={panel} dispatch={dispatch} onTry={tryWith} lock={lock} />
          <Status mutation={tried} />
        </div>
      ) : (
        <Status mutation={tried} />
      )}
    </article>
  );
}
