import { useTranslation } from "react-i18next";

type Pending = { isPending: boolean; error: Error | null };

/** What a load or a change is doing: working, or why it was not done. Says nothing once it is done. */
export function Status({ query, mutation }: { query?: Pending; mutation?: Pending }) {
  const { t } = useTranslation();
  const state = query ?? mutation;
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" data-tone="bad">
        {t("app.error", { reason: state.error.message })}
      </p>
    );
  if (state.isPending) return <output className="note">{t("app.busy")}</output>;
  return null;
}
