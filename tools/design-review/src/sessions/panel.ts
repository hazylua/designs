// A candidate's panel of values: what the reader typed into each field, before it is tried.
import type { PanelEntry } from "./types.ts";

export type FieldKind = "boolean" | "number" | "string";
export type PanelState = { filter: string; drafts: Record<string, string | boolean> };

export const emptyPanel: PanelState = { filter: "", drafts: {} };

export type PanelAction = { type: "filter"; text: string } | { type: "type"; path: string; draft: string | boolean } | { type: "putBack"; path: string };

export function panelReducer(state: PanelState, action: PanelAction): PanelState {
  switch (action.type) {
    case "filter":
      return { ...state, filter: action.text };
    case "type":
      return { ...state, drafts: { ...state.drafts, [action.path]: action.draft } };
    case "putBack": {
      const { [action.path]: _, ...drafts } = state.drafts;
      return { ...state, drafts };
    }
  }
}

/** The kind of value a field edits: the kind the candidate gives, and text for a null. */
export const kindOf = (entry: PanelEntry): FieldKind =>
  typeof entry.original === "boolean" ? "boolean" : typeof entry.original === "number" ? "number" : "string";

/** What a draft becomes when tried; null while it is not a value of its kind (an empty or partial number). */
export function valueOfDraft(kind: FieldKind, draft: string | boolean): string | number | boolean | null {
  if (kind === "boolean") return draft === true;
  if (kind === "number") {
    const n = typeof draft === "string" && draft.trim() !== "" ? Number(draft) : Number.NaN;
    return Number.isFinite(n) ? n : null;
  }
  return String(draft);
}

export const isTweaked = (entry: PanelEntry): boolean => JSON.stringify(entry.value) !== JSON.stringify(entry.original);
export const shown = (v: unknown): string => (typeof v === "string" ? v : JSON.stringify(v));
export const matches = (label: string, filter: string): boolean => !filter.trim() || label.toLowerCase().includes(filter.trim().toLowerCase());
