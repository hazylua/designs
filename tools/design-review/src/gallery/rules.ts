import type { ViewKind, ViewRef } from "./types.ts";

/** The view's file, from the repository's root. A component of one of the system's extensions (`extension`, the
 *  folder name under extensions/) lives in that extension's components/ folder. */
export const fileOf = (ref: ViewRef, extension?: string): string =>
  `systems/${ref.system}/${ref.kind === "component" ? `${extension ? `extensions/${extension}/` : ""}components/${ref.name}.json` : `examples/${ref.name}.interface.json`}`;

export const sameView = (x: ViewRef, y: ViewRef): boolean => x.system === y.system && x.kind === y.kind && x.name === y.name;

/** The references with `ref` added at the end; one already there stays where it is. */
export const withReference = (refs: readonly ViewRef[], ref: ViewRef): ViewRef[] =>
  refs.some((r) => sameView(r, ref)) ? [...refs] : [...refs, { system: ref.system, kind: ref.kind, name: ref.name }];

export const withoutReference = (refs: readonly ViewRef[], ref: ViewRef): ViewRef[] => refs.filter((r) => !sameView(r, ref));

/** The references a request for `system` takes: those of other systems stay in the chat for a later request. */
export const referencesFor = (refs: readonly ViewRef[], system: string): ViewRef[] => refs.filter((r) => r.system === system);

const KIND_WORDS: Record<ViewKind, string> = {
  component: "component",
  screen: "screen",
};

/** The request's words with the references after them, each with its file, so an agent reads what the person
 *  pointed at before anything else. The words alone when there are none. */
export function requestWithReferences(text: string, refs: readonly ViewRef[], extensionOf: (ref: ViewRef) => string | undefined = () => undefined): string {
  if (!refs.length) return text;
  const lines = refs.map((r) => `- ${KIND_WORDS[r.kind]} ${r.name} (${fileOf(r, extensionOf(r))})`);
  return `${text}\n\nThe person picked these views in the gallery as references; the request is about them:\n${lines.join("\n")}`;
}

/** The address of a view's own screen in the gallery, so Back, a reload and a shared link all return to it. */
export const hrefOf = (ref: ViewRef): string => `/gallery?view=${ref.system}/${ref.kind}/${ref.name}`;

const named = (x: string | undefined): x is string => Boolean(x && /^[a-z0-9-]+$/.test(x));

/** The view a gallery address opens, or null when it opens the grid. */
export function viewFromSearch(search: string): ViewRef | null {
  const [system, kind, name, ...rest] = (new URLSearchParams(search).get("view") ?? "").split("/");
  if (rest.length || !named(system) || !named(name) || (kind !== "component" && kind !== "screen")) return null;
  return { system, kind, name };
}
