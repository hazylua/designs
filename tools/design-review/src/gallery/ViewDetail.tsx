import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { ChatToggle } from "./ChatToggle.tsx";
import { useInChat } from "./chat.ts";
import { viewQuery } from "./queries.ts";
import type { GalleryView } from "./types.ts";

/**
 * One view's own screen, over the gallery: Self's inner navigation. It wipes in from the inline-start edge and back out
 * the same way (`leaving`), Back and Escape close it, and the gallery stays as it was beneath it. The view is drawn in
 * full: every variant, state and example of a component, or the whole screen.
 */
export function ViewDetail({ view, leaving, onClose, onLeft }: { view: GalleryView; leaving: boolean; onClose: () => void; onLeft: () => void }) {
  const { t } = useTranslation();
  const drawing = useQuery(viewQuery(view));
  const { inChat } = useInChat(view);
  const heading = useRef<HTMLHeadingElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const label = t(`gallery.kind.${view.kind}`, { name: view.name });
  // The layer starts under the header band, which stays in view as the way to the other screens.
  useLayoutEffect(() => {
    const band = document.querySelector(".band");
    document.documentElement.style.setProperty("--band-height", `${band?.getBoundingClientRect().height ?? 0}px`);
  }, []);
  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <section
      className="detail"
      aria-labelledby="detail-h"
      data-leaving={leaving || undefined}
      data-in-chat={inChat || undefined}
      // Under reduced motion the wipe takes 1ms, so it still ends and the layer still goes.
      onAnimationEnd={() => leaving && onLeft()}
    >
      <header className="detail-head">
        <button type="button" data-small="" onClick={onClose}>
          {t("gallery.detail.back")}
        </button>
        <h3 id="detail-h" ref={heading} tabIndex={-1}>
          {label}
        </h3>
        <ChatToggle view={view} />
      </header>
      <div className="detail-body">
        {/* A component's drawing carries its own title, words and file; a screen has only its name above. */}
        {view.kind === "screen" && view.description ? <p className="note">{view.description}</p> : null}
        {view.kind === "screen" ? <p className="note code">{view.file}</p> : null}
        <Status query={drawing} />
        {drawing.data ? (
          <iframe
            ref={frame}
            className="detail-frame"
            // No scripts, which a drawing never needs; same origin, so the frame can be sized to the drawing.
            sandbox="allow-same-origin"
            title={t("gallery.view.frame", { view: label })}
            srcDoc={drawing.data.html}
            onLoad={() => {
              const doc = frame.current?.contentDocument;
              if (frame.current && doc && view.kind === "component") frame.current.style.blockSize = `${doc.documentElement.scrollHeight}px`;
            }}
          />
        ) : null}
      </div>
    </section>
  );
}
