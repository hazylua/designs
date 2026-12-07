import type { GalleryError } from "../gallery/index.ts";
import type { SessionError } from "../sessions/index.ts";
import { createI18n } from "./i18n.ts";

const { t } = createI18n();

/** A refusal in the default language, for the agent's side and for logs. The screen translates its own. */
export const describeError = (error: SessionError): string => t(`sessions.error.${error.code}`, { ...error });
export const describeGalleryError = (error: GalleryError): string => t(`gallery.error.${error.code}`, { ...error });
