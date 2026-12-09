import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { ChatToggle } from "./ChatToggle.tsx";
import { useInChat } from "./chat.ts";
import { viewQuery } from "./queries.ts";
import { hrefOf } from "./rules.ts";
import type { GalleryView } from "./types.ts";

/** Whether the element has come within a screen's height of the viewport; it stays true once it has. */
function useNear(): [React.RefObject<HTMLLIElement | null>, boolean] {
  const ref = useRef<HTMLLIElement | null>(null);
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

/** One view in the gallery's grid: its name in the header, with Add to chat, over a simple example of it. The name and
 *  the example open the view's own screen. */
export function ViewTile({ view, onOpen }: { view: GalleryView; onOpen: (view: GalleryView, from: HTMLElement) => void }) {
  const { t } = useTranslation();
  const [tile, near] = useNear();
  const drawing = useQuery({ ...viewQuery(view, true), enabled: near });
  const { inChat } = useInChat(view);
  const label = t(`gallery.kind.${view.kind}`, { name: view.name });
  const open = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onOpen(view, e.currentTarget);
  };
  return (
    <li ref={tile} className="tile" aria-labelledby={`t-${view.kind}-${view.name}`} data-in-chat={inChat || undefined} data-view={`${view.kind}/${view.name}`}>
      <header className="tile-head">
        <h4 id={`t-${view.kind}-${view.name}`}>
          <a href={hrefOf(view)} onClick={open}>
            {view.name}
          </a>
        </h4>
        <ChatToggle view={view} />
      </header>
      {/* The example repeats the name's link for the pointer; the keyboard reaches the view through the name alone. */}
      <a className="tile-sample" data-kind={view.kind} href={hrefOf(view)} onClick={open} tabIndex={-1} aria-hidden="true">
        {drawing.data ? (
          <iframe sandbox="" title={t("gallery.view.frame", { view: label })} srcDoc={drawing.data.html} loading="lazy" tabIndex={-1} />
        ) : near ? (
          <Status query={drawing} />
        ) : null}
      </a>
    </li>
  );
}
