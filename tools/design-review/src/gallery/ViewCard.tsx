import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { addReference, referencesQuery, removeReference, viewQuery } from "./queries.ts";
import { sameView } from "./rules.ts";
import type { GalleryView, ViewRef } from "./types.ts";

/** Whether the element has come within a screen's height of the viewport; it stays true once it has. */
function useNear(): [React.RefObject<HTMLElement | null>, boolean] {
  const ref = useRef<HTMLElement | null>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return;
    const seen = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "100% 0px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, [near]);
  return [ref, near];
}

/** One view: its name, description and drawing, with Add to chat (or Remove from chat once it is there). */
export function ViewCard({ view }: { view: GalleryView }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const [card, near] = useNear();
  const frame = useRef<HTMLIFrameElement>(null);
  const drawing = useQuery({ ...viewQuery(view), enabled: near });
  const refs = useQuery(referencesQuery);
  const inChat = (refs.data ?? []).some((r) => sameView(r, view));
  const set = (next: ViewRef[]) => client.setQueryData(referencesQuery.queryKey, next);
  const ref: ViewRef = { system: view.system, kind: view.kind, name: view.name };
  const toggle = useMutation({ mutationFn: () => (inChat ? removeReference.orThrow(ref) : addReference.orThrow(ref)), onSuccess: set });
  const label = t(`gallery.kind.${view.kind}`, { name: view.name });
  return (
    <article ref={card} className="card view" aria-labelledby={`v-${view.kind}-${view.name}`} data-in-chat={inChat || undefined}>
      <div className="row">
        <h3 id={`v-${view.kind}-${view.name}`}>{label}</h3>
        <button
          type="button"
          aria-pressed={inChat}
          data-primary={inChat ? undefined : ""}
          disabled={toggle.isPending || !refs.data}
          onClick={() => toggle.mutate()}
        >
          {inChat ? t("gallery.view.remove") : t("gallery.view.add")}
        </button>
      </div>
      {view.description ? <p className="note">{view.description}</p> : null}
      <p className="note mono">{view.file}</p>
      {drawing.data ? (
        <iframe
          ref={frame}
          className="frame"
          // No scripts, which a drawing never needs; same origin, so the frame can be sized to the drawing.
          sandbox="allow-same-origin"
          title={t("gallery.view.frame", { view: label })}
          srcDoc={drawing.data.html}
          onLoad={() => {
            const doc = frame.current?.contentDocument;
            if (frame.current && doc) frame.current.style.blockSize = `${doc.documentElement.scrollHeight}px`;
          }}
        />
      ) : null}
      {near ? <Status query={drawing} /> : null}
      <Status mutation={toggle} />
    </article>
  );
}
