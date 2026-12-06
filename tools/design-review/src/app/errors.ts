import type { SessionError } from "../sessions/index.ts";
import { createI18n } from "./i18n.ts";

const { t } = createI18n();

/** A refusal in the default language, for the agent's side and for logs. The screen translates its own. */
export const describeError = (error: SessionError): string => t(`sessions.error.${error.code}`, { ...error });
