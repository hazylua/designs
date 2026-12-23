import type { ConfigError } from "../palettes/index.ts";
import type { MessageId, Translate } from "./messages.ts";

const PALETTE_FIELD = /^palettes\.(.+)\.(hueShift|chroma|chromaFactor|hueBand)(?:\[\d\])?$/;
const HARMONIZE_FIELD = /^harmonize\.(amount|maxRotation|minChroma)$/;
const ROLE_FIELD = /^roles\.(.+)\.(light|dark)$/;

type PaletteField = "hueShift" | "chroma" | "chromaFactor" | "hueBand";
type HarmonizeField = "amount" | "maxRotation" | "minChroma";

function fieldText(where: string, t: Translate): string {
  const palette = PALETTE_FIELD.exec(where);
  if (palette) return t(`field.${palette[2] as PaletteField}`, { palette: palette[1] });
  const harmonize = HARMONIZE_FIELD.exec(where);
  if (harmonize) return t(`field.harmonize.${harmonize[1] as HarmonizeField}`);
  const role = ROLE_FIELD.exec(where);
  if (role) return t("field.role", { role: role[1], mode: role[2] });
  return where.startsWith("tones[") ? t("field.tones") : where;
}

function loopOf(chain: string[]): string[] {
  return chain.slice(chain.indexOf(chain.at(-1) ?? ""), -1);
}

export function causeText({ code, detail }: ConfigError, t: Translate, locale: string): string {
  if (code === "invalid-number") {
    const id: MessageId = Number.isFinite(detail.max) ? "cause.invalid-number.range" : "cause.invalid-number.min";
    return t(id, { ...detail, field: fieldText(String(detail.where), t) });
  }
  if (code === "palette-cycle") return t("cause.palette-cycle", { names: new Intl.ListFormat(locale).format(loopOf(detail.chain as string[])) });
  return t(`cause.${code}`, detail);
}
