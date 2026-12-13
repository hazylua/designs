import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { galleryQuery } from "./queries.ts";
import { ReferenceTray } from "./ReferenceTray.tsx";
import { hrefOf, sameView, viewFromSearch } from "./rules.ts";
import { VIEW_KINDS, type GalleryView, type ViewRef } from "./types.ts";
import { ViewDetail } from "./ViewDetail.tsx";
import { ViewTile } from "./ViewTile.tsx";

/** The gallery: every component and example screen of a system, each a tile in one Work grid showing a simple example,
 *  each a click away from its own screen and from the chat's context. */
export function Gallery({ systems }: { systems: string[] }) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState<ViewRef | null>(() => viewFromSearch(location.search));
  const [system, setSystem] = useState(opened?.system ?? systems[0] ?? "");
  const [leaving, setLeaving] = useState(false);
  const [filter, setFilter] = useState("");
  // The tile that opened the view, so closing returns focus to it.
  const opener = useRef<HTMLElement | null>(null);
  const gallery = useQuery({
    ...galleryQuery(system),
    enabled: Boolean(system),
  });
  const words = filter.trim().toLowerCase();
  const shown = (gallery.data?.views ?? []).filter((v) => !words || v.name.includes(words) || v.description.toLowerCase().includes(words));
  const detail = opened ? gallery.data?.views.find((v) => sameView(v, opened)) : undefined;

  // Back and Forward move between the grid and a view's screen; leaving one plays its wipe out first.
  useEffect(() => {
    const onPop = () => {
      const next = viewFromSearch(location.search);
      if (next) {
        setLeaving(false);
        setOpened(next);
      } else setLeaving(true);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const open = (view: GalleryView, from: HTMLElement) => {
    opener.current = from;
    history.pushState({ view: hrefOf(view) }, "", hrefOf(view));
    setLeaving(false);
    setOpened(view);
  };
  const close = useCallback(() => {
    // A view opened from the grid goes back in history; one the address opened replaces it with the grid's.
    if ((history.state as { view?: string } | null)?.view) history.back();
    else {
      history.replaceState(null, "", "/gallery");
      setLeaving(true);
    }
  }, []);
  const left = () => {
    setOpened(null);
    setLeaving(false);
    const back = opened && document.querySelector<HTMLElement>(`[data-view="${opened.kind}/${opened.name}"] h4 a`);
    (back ?? opener.current)?.focus();
  };

  return (
    <div className="gallery">
      <div className="gallery-main" inert={detail && !leaving ? true : undefined}>
        <header className="page-head" aria-labelledby="gallery-h">
          <h2 id="gallery-h">{t("gallery.title")}</h2>
          <p className="note">{t("gallery.intro")}</p>
        </header>
        <div className="toolbar">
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
            {gallery.data ? (
              <span className="chip code">
                {t("gallery.meta", {
                  system: gallery.data.system,
                  version: gallery.data.version,
                })}
              </span>
            ) : null}
          </div>
          <ReferenceTray on="gallery" />
          <Status query={gallery} />
        </div>
        {VIEW_KINDS.map((kind) => {
          const views = shown.filter((v) => v.kind === kind);
          return views.length ? (
            <section key={kind} aria-labelledby={`gallery-${kind}`} className="group">
              <h3 id={`gallery-${kind}`}>{t(`gallery.section.${kind}`, { count: views.length })}</h3>
              <ul className="work-grid" data-kind={kind}>
                {views.map((v) => (
                  <ViewTile key={`${v.kind}/${v.name}`} view={v} onOpen={open} />
                ))}
              </ul>
            </section>
          ) : null;
        })}
        {gallery.data && !shown.length ? <p className="note">{t("gallery.nothing")}</p> : null}
      </div>
      {detail ? <ViewDetail key={`${detail.kind}/${detail.name}`} view={detail} leaving={leaving} onClose={close} onLeft={left} /> : null}
    </div>
  );
}
