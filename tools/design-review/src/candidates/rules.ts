import { isObject, isPrimitive, pointerOf } from "../shared/json.ts";
import type { Candidate, Changes, PanelValue, Pair, TokenChange } from "./types.ts";

/** Changes in order, later ones over earlier ones: a file replaces the file, a token change replaces that token's. */
export function merge(...changes: ReadonlyArray<Partial<Pick<Candidate, "files" | "tokens">> | undefined>): Changes {
  const files: Changes["files"] = {};
  const tokens = new Map<string, TokenChange>();
  for (const c of changes) {
    Object.assign(files, structuredClone(c?.files ?? {}));
    for (const t of c?.tokens ?? []) tokens.set(`${t.file}#${t.token}`, structuredClone(t));
  }
  return { files, tokens: [...tokens.values()] };
}

export const isEmpty = (changes: Changes): boolean => !Object.keys(changes.files).length && !changes.tokens.length;

/** The interfaces a candidate gives whole, by name: a screen candidate is drawn as its resolved interface. */
export const screensOf = (changes: Partial<Pick<Candidate, "files">>): string[] =>
  Object.keys(changes.files ?? {}).flatMap((p) => p.match(/^examples\/([a-z0-9-]+)\.interface\.json$/)?.[1] ?? []);

const HIDDEN = new Set(["$schema", "$description", "description"]);

/**
 * Every value a candidate sets that differs from `base` (a function from a file's path to that file's JSON as the
 * session keeps it, or undefined for a new file), as { path, value }: a whole new file shows all its values, a token
 * change all of its own. Descriptions are words, not values, and are left out.
 */
export function panelValues(candidate: Candidate, base: (path: string) => unknown): PanelValue[] {
  const out: PanelValue[] = [];
  const walk = (v: unknown, keys: string[], against: unknown): void => {
    if (HIDDEN.has(keys.at(-1) ?? "")) return;
    if (isPrimitive(v)) {
      if (against === undefined || JSON.stringify(v) !== JSON.stringify(against)) out.push({ path: pointerOf(keys), value: v });
      return;
    }
    for (const [k, x] of Object.entries(v as object))
      walk(x, [...keys, k], isObject(against) || Array.isArray(against) ? (against as Record<string, unknown>)[k] : undefined);
  };
  for (const [path, content] of Object.entries(candidate.files ?? {})) walk(content, ["files", path], base(path));
  (candidate.tokens ?? []).forEach((t, i) => walk(t.$value, ["tokens", String(i), "$value"], undefined));
  return out;
}

/** A pointer into a candidate as a reader reads it: the file or the token, then the keys inside, with no escapes. */
export function labelOf(candidate: Candidate, path: string): string {
  const keys = path
    .slice(1)
    .split("/")
    .map((k) => k.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (keys[0] === "tokens") {
    const t = candidate.tokens?.[Number(keys[1])];
    return [t ? `${t.file}#${t.token}` : "", ...keys.slice(3)].join(" › ");
  }
  return keys.slice(1).join(" › ");
}

/** What a candidate changes, as keys two candidates share when they change the same thing: `file#token` for a token,
 *  the path for a whole file. */
export const changedKeys = (candidate: Partial<Pick<Candidate, "files" | "tokens">>): string[] => [
  ...(candidate.tokens ?? []).map((t) => `${t.file}#${t.token}`),
  ...Object.keys(candidate.files ?? {}),
];

/**
 * A plan's rounds with every interface that gives no version written against `version`, the system's current one.
 * Plan files leave the version out so a release doesn't make them stale; the check still holds each interface to the
 * current system, so a plan that no longer fits it fails there. Interfaces that give a version keep it.
 */
export function withSystemVersion(rounds: readonly Pair[], version: string): Pair[] {
  const stamp = (c: Candidate): Candidate =>
    c.files
      ? {
          ...c,
          files: Object.fromEntries(
            Object.entries(c.files).map(([path, file]) => [
              path,
              screensOf({ files: { [path]: file } }).length && !("version" in file) ? { ...file, version } : file,
            ]),
          ),
        }
      : c;
  return rounds.map((round) => ({ ...round, candidates: { a: stamp(round.candidates.a), b: stamp(round.candidates.b) } }));
}
