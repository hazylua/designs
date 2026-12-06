// Writing a JSON file again the way its author laid it out, when only its values change.
import { escapeToken, getAt, isPrimitive } from "./json.ts";

/** Where each value without parts sits in a JSON text, by JSON Pointer: [start, end). The text must be valid JSON. */
export function valueSpans(text: string): Map<string, [number, number]> {
  const spans = new Map<string, [number, number]>();
  let i = 0;
  const space = (): void => {
    while (i < text.length && " \t\n\r".includes(text.charAt(i))) i++;
  };
  const string = (): string => {
    const start = i++;
    while (text[i] !== '"') i += text[i] === "\\" ? 2 : 1;
    i++;
    return JSON.parse(text.slice(start, i)) as string;
  };
  const value = (at: string): void => {
    space();
    const open = text[i];
    if (open === "{" || open === "[") {
      i++;
      space();
      if (text[i] === (open === "{" ? "}" : "]")) {
        i++;
        return;
      }
      for (let n = 0; ; n++) {
        space();
        let key = String(n);
        if (open === "{") {
          key = string();
          space();
          i++; // the colon
        }
        value(`${at}/${escapeToken(key)}`);
        space();
        if (text[i++] !== ",") return;
      }
    }
    const start = i;
    if (open === '"') string();
    else while (i < text.length && !" \t\n\r,]}".includes(text.charAt(i))) i++;
    spans.set(at, [start, i]);
  };
  value("");
  return spans;
}

/** A value with every value without parts made null: two values with the same shape differ only in those. */
const shapeOf = (v: unknown): unknown =>
  isPrimitive(v) ? null : Array.isArray(v) ? v.map(shapeOf) : Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, shapeOf(x)]));

const parsed = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * The JSON text for `next`, laid out as `text` is where it can be: when the two have the same shape (the same keys in
 * the same order, the same lengths), only the values that differ are replaced in the text, so a hand-formatted file
 * keeps its lines. Otherwise, standard JSON with two spaces.
 */
export function relayout(text: string, next: unknown): string {
  const before = parsed(text);
  if (before === undefined || JSON.stringify(shapeOf(before)) !== JSON.stringify(shapeOf(next))) return JSON.stringify(next, null, 2) + "\n";
  const edits = [...valueSpans(text)].filter(([at]) => JSON.stringify(getAt(before, at)) !== JSON.stringify(getAt(next, at)));
  let out = text;
  for (const [at, [start, end]] of edits.toSorted((x, y) => y[1][0] - x[1][0])) out = out.slice(0, start) + JSON.stringify(getAt(next, at)) + out.slice(end);
  return out;
}
