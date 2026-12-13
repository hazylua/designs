import { useTranslation } from "react-i18next";
import { Status } from "../shared/Status.tsx";
import { useInChat } from "./chat.ts";
import type { ViewRef } from "./types.ts";

/** Add to chat, or Remove from chat once the view is there. */
export function ChatToggle({ view }: { view: ViewRef }) {
  const { t } = useTranslation();
  const { inChat, toggle, ready } = useInChat(view);
  return (
    <>
      <button type="button" data-small="" aria-pressed={inChat} disabled={toggle.isPending || !ready} onClick={() => toggle.mutate()}>
        {inChat ? t("gallery.view.remove") : t("gallery.view.add")}
      </button>
      <Status mutation={toggle} />
    </>
  );
}
