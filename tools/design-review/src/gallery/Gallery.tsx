import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { galleryQuery } from "./queries.ts";
import { ReferenceTray } from "./ReferenceTray.tsx";
import { VIEW_KINDS } from "./types.ts";
import { ViewCard } from "./ViewCard.tsx";

/** The gallery: every component and example screen of a system, drawn as it is now, each one a click away from the
 *  chat's context. */
export function Gallery({ systems }: { systems: string[] }) {
  const { t } = useTranslation();
  const [system, setSystem] = useState(systems[0] ?? "");
  const [filter, setFilter] = useState("");
  const gallery = useQuery({ ...galleryQuery(system), enabled: Boolean(system) });
  const words = filter.trim().toLowerCase();
  const shown = (gallery.data?.views ?? []).filter((v) => !words || v.name.includes(words) || v.description.toLowerCase().includes(words));
  return (
    <>
      <section className="card" aria-labelledby="gallery-h">
        <div className="row">
          <h2 id="gallery-h">{t("gallery.title")}</h2>
          <a href="/">{t("gallery.back")}</a>
        </div>
        <p className="note">{t("gallery.intro")}</p>
        <div className="row">
          {systems.length > 1 ? (
            <>
              <label htmlFor="gallery-system">{t("gallery.system")}</label>
              <select id="gallery-system" value={system} onChange={(e) => setSystem(e.target.value)}>
                {systems.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </>
          ) : null}
          <label htmlFor="gallery-filter">{t("gallery.filter")}</label>
          <input id="gallery-filter" type="search" value={filter} onChange={(e) => setFilter(e.target.value)} />
          {gallery.data ? <span className="note">{t("gallery.meta", { system: gallery.data.system, version: gallery.data.version })}</span> : null}
        </div>
        <ReferenceTray on="gallery" />
        <Status query={gallery} />
      </section>
      {VIEW_KINDS.map((kind) => {
        const views = shown.filter((v) => v.kind === kind);
        return views.length ? (
          <section key={kind} aria-labelledby={`gallery-${kind}`} className="stack">
            <h2 id={`gallery-${kind}`}>{t(`gallery.section.${kind}`, { count: views.length })}</h2>
            <div className="views">
              {views.map((v) => (
                <ViewCard key={`${v.kind}/${v.name}`} view={v} />
              ))}
            </div>
          </section>
        ) : null;
      })}
      {gallery.data && !shown.length ? <p className="note">{t("gallery.nothing")}</p> : null}
    </>
  );
}
