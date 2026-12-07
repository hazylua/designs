// JSON values and JSON Pointers (RFC 6901): reading, setting, and the values without parts a document holds.

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type JsonObject = { [key: string]: Json };
export type Primitive = null | boolean | number | string;

export const isObject = (v: unknown): v is JsonObject => v !== null && typeof v === "object" && !Array.isArray(v);
export const isPrimitive = (v: unknown): v is Primitive => v === null || ["string", "number", "boolean"].includes(typeof v);

const unescapeToken = (s: string): string => s.replace(/~1/g, "/").replace(/~0/g, "~");
export const escapeToken = (s: string): string => s.replace(/~/g, "~0").replace(/\//g, "~1");
export const pointerOf = (keys: readonly string[]): string => keys.map((k) => "/" + escapeToken(k)).join("");

/** The keys a pointer names, unescaped; null when it is not a pointer. "" is the whole document. */
export function keysOf(pointer: string): string[] | null {
  if (pointer === "") return [];
  if (!pointer.startsWith("/")) return null;
  return pointer.slice(1).split("/").map(unescapeToken);
}

/** The value at a pointer, or undefined when there is none. */
export function getAt(doc: unknown, pointer: string): unknown {
  const keys = keysOf(pointer);
  if (!keys) return undefined;
  let v: unknown = doc;
  for (const k of keys) {
    if (v === null || typeof v !== "object" || !Object.hasOwn(v, k)) return undefined;
    v = (v as Record<string, unknown>)[k];
  }
  return v;
}

/** A copy of `doc` with the existing value at `pointer` replaced. The pointer must name a value `doc` holds. */
export function withValueAt<T>(doc: T, pointer: string, value: unknown): T {
  const keys = keysOf(pointer);
  if (!keys?.length) return value as T;
  const copy = structuredClone(doc);
  let v = copy as unknown as Record<string, unknown>;
  for (const k of keys.slice(0, -1)) v = v[k] as Record<string, unknown>;
  v[keys[keys.length - 1] as string] = value;
  return copy;
}
