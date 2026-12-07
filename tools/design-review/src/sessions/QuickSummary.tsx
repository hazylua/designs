import { useTranslation } from "react-i18next";
import { useListFormat } from "./format.ts";
import type { SessionView } from "./types.ts";

/** A session at a glance, as it opens: where it is, its rounds by verdict, and its release. */
export function QuickSummary({ view }: { view: SessionView }) {
  const { t } = useTranslation();
  const list = useListFormat();
  const h = view.history;
  if (!h.rounds.length) return <p className="lead">{t("sessions.quick.generating")}</p>;
  const count = (v: string | null) => h.rounds.filter((r) => r.verdict === v).length;
  const picked = count("a") + count("b");
  const parts = [
    t("sessions.quick.rounds", { count: h.rounds.length }),
    ...(picked ? [t("sessions.quick.picked", { count: picked })] : []),
    ...(count("keep") ? [t("sessions.quick.keep", { count: count("keep") })] : []),
    ...(count("retry") ? [t("sessions.quick.retry", { count: count("retry") })] : []),
    ...(count(null) ? [t("sessions.quick.open", { count: count(null) })] : []),
  ];
  const release = h.outcome?.result === "finished" ? h.outcome.release : null;
  return (
    <p className="lead">
      {t("sessions.quick.line", { state: t(`sessions.quick.state.${view.state}`), counts: list(parts) })}
      {release ? ` ${t("sessions.quick.release", { version: release.version })}` : ""}
    </p>
  );
}
