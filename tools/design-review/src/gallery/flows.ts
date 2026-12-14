import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repoDir } from "../shared/repo.ts";
import { err, ok, type Result } from "../shared/result.ts";
import { drawFocus, drawScreen, resolveSystem, systemDir, systemNames } from "../systems/index.ts";
import { fileOf, withoutReference, withReference } from "./rules.ts";
import { readReferences, writeReferences } from "./store.ts";
import type { Gallery, GalleryError, GalleryView, ViewKind, ViewRef } from "./types.ts";

const descriptionOf = (file: string): string => {
  try {
    const d: unknown = (JSON.parse(readFileSync(file, "utf8")) as { description?: unknown }).description;
    return typeof d === "string" ? d : "";
  } catch {
    return "";
  }
};

const namesIn = (dir: string, suffix: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith(suffix))
        .map((f) => f.slice(0, -suffix.length))
        .toSorted()
    : [];

/** The extension (folder under the system's extensions/) a component lives in, or undefined for a core one. */
export function extensionOf(ref: ViewRef): string | undefined {
  if (ref.kind !== "component") return undefined;
  const extensions = join(systemDir(ref.system), "extensions");
  if (!existsSync(extensions)) return undefined;
  return readdirSync(extensions).find((e) => existsSync(join(extensions, e, "components", `${ref.name}.json`)));
}

/** A system's component names, core then each extension's. */
const componentNames = (dir: string): string[] => {
  const extensions = join(dir, "extensions");
  const extra = existsSync(extensions) ? readdirSync(extensions).flatMap((e) => namesIn(join(extensions, e, "components"), ".json")) : [];
  return [...namesIn(join(dir, "components"), ".json"), ...extra].toSorted();
};

function viewsOf(system: string): GalleryView[] {
  const dir = systemDir(system);
  const of = (kind: ViewKind, names: string[]) =>
    names.map((name) => {
      const ref = { system, kind, name };
      const file = fileOf(ref, extensionOf(ref));
      return { ...ref, file, description: descriptionOf(join(repoDir, file)) };
    });
  // A screen is drawn from its resolved file, so only interfaces that have one are listed.
  const screens = namesIn(join(dir, "examples"), ".interface.json").filter((n) => existsSync(join(dir, "examples", `${n}.resolved.json`)));
  return [...of("component", componentNames(dir)), ...of("screen", screens)];
}

/** Every view of a system: its components, then its example screens. */
export function galleryOf(system: string): Result<Gallery, GalleryError> {
  if (!systemNames().includes(system)) return err({ code: "not-a-system", system });
  return ok({
    system,
    version: resolveSystem(systemDir(system)).version,
    views: viewsOf(system),
  });
}

const isView = (ref: ViewRef): boolean => systemNames().includes(ref.system) && viewsOf(ref.system).some((v) => v.kind === ref.kind && v.name === ref.name);

/** A view drawn as the system is now: a component with all its variants and states, or a resolved screen. As a
 *  `sample`, a component is its first example alone; a screen is the same page either way. */
export async function drawView(ref: ViewRef, sample = false): Promise<Result<{ html: string }, GalleryError>> {
  if (!systemNames().includes(ref.system)) return err({ code: "not-a-system", system: ref.system });
  if (!isView(ref)) return err({ code: "not-a-view", kind: ref.kind, name: ref.name });
  const dir = systemDir(ref.system);
  if (ref.kind === "screen") return ok({ html: drawScreen(dir, ref.name) });
  return ok({
    html: await drawFocus(dir, ref.system, { tokens: [], components: [ref.name], contrast: false, sample }, resolveSystem(dir)),
  });
}

/** The chat's references, without any whose view no longer exists. */
export const chatReferences = (): ViewRef[] => readReferences().filter(isView);

export function addReference(ref: ViewRef): Result<ViewRef[], GalleryError> {
  if (!systemNames().includes(ref.system)) return err({ code: "not-a-system", system: ref.system });
  if (!isView(ref)) return err({ code: "not-a-view", kind: ref.kind, name: ref.name });
  const refs = withReference(chatReferences(), ref);
  writeReferences(refs);
  return ok(refs);
}

export function removeReference(ref: ViewRef): ViewRef[] {
  const refs = withoutReference(chatReferences(), ref);
  writeReferences(refs);
  return refs;
}

export function resetReferences(): ViewRef[] {
  writeReferences([]);
  return [];
}
