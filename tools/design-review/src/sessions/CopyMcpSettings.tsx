import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

/** The settings an MCP client needs to reach this app, in the `mcpServers` format many clients read, with the
 *  address the page is served from. */
export const mcpSettings = (origin: string): string =>
  JSON.stringify({ mcpServers: { "design-review": { type: "http", url: new URL("/mcp", origin).href } } }, null, 2);

/** Copies the MCP settings to the clipboard, and says when it did or why it could not. */
export function CopyMcpSettings() {
  const { t } = useTranslation();
  const copy = useMutation({ mutationFn: () => navigator.clipboard.writeText(mcpSettings(window.location.origin)) });
  return (
    <>
      <button type="button" disabled={copy.isPending} onClick={() => copy.mutate()}>
        {t("sessions.home.copyMcp")}
      </button>
      <output className="note" aria-live="polite">
        {copy.isSuccess ? t("sessions.home.copiedMcp") : copy.isError ? t("sessions.home.copyMcpFailed", { reason: copy.error.message }) : ""}
      </output>
    </>
  );
}
