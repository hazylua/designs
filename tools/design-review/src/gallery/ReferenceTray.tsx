import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { referencesQuery, removeReference, resetReferences } from "./queries.ts";
import type { ViewRef } from "./types.ts";

/** The views in the chat's context, each with a way to take it out, and Reset references to take them all out. On
 *  the chat it links to the gallery, and in the gallery back to the chat. */
export function ReferenceTray({ on }: { on: "chat" | "gallery" }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const refs = useQuery(referencesQuery);
  const set = (next: ViewRef[]) => client.setQueryData(referencesQuery.queryKey, next);
  const remove = useMutation({ mutationFn: (ref: ViewRef) => removeReference.orThrow(ref), onSuccess: set });
  const reset = useMutation({ mutationFn: () => resetReferences.orThrow(), onSuccess: set });
  const list = refs.data ?? [];
  return (
    <div className="references">
      <div className="row">
        <span className="note">{list.length ? t("gallery.refs.count", { count: list.length }) : t("gallery.refs.none")}</span>
        {list.length ? (
          <button type="button" data-small="" disabled={reset.isPending} onClick={() => reset.mutate()}>
            {t("gallery.refs.reset")}
          </button>
        ) : null}
        {on === "chat" ? <a href="/gallery">{t("gallery.refs.toGallery")}</a> : <a href="/#prompt">{t("gallery.refs.toChat")}</a>}
      </div>
      {list.length ? (
        <ul className="chips">
          {list.map((r) => (
            <li key={`${r.system}/${r.kind}/${r.name}`}>
              <span>{t(`gallery.kind.${r.kind}`, { name: r.name })}</span>
              <button
                type="button"
                data-small=""
                aria-label={t("gallery.refs.remove", { view: t(`gallery.kind.${r.kind}`, { name: r.name }) })}
                disabled={remove.isPending}
                onClick={() => remove.mutate(r)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <Status query={refs} />
      <Status mutation={remove} />
      <Status mutation={reset} />
    </div>
  );
}
